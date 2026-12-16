import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Navigation, MapPin, Clock, Route as RouteIcon } from 'lucide-react';
import { locationAPI } from '../services/api';
import { buildGoogleMapsNavigationUrl } from '../services/geolocation';

let googleMapsScriptPromise = null;

function loadGoogleMapsScript(scriptUrl) {
  if (window.google?.maps) {
    return Promise.resolve(window.google.maps);
  }
  if (googleMapsScriptPromise) {
    return googleMapsScriptPromise;
  }
  googleMapsScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = scriptUrl;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google.maps);
    script.onerror = () => {
      googleMapsScriptPromise = null;
      reject(new Error('Failed to load Google Maps JavaScript API script.'));
    };
    document.head.appendChild(script);
  });
  return googleMapsScriptPromise;
}

function createLeafletBadgeIcon(label, bgColor) {
  return L.divIcon({
    className: 'fb-map-pin',
    html: `<div style="background:${bgColor};color:#fff;font-weight:700;font-size:11px;padding:4px 8px;border-radius:999px;border:2px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,0.28);white-space:nowrap;">${label}</div>`,
    iconSize: [44, 26],
    iconAnchor: [22, 13],
  });
}

export default function FoodBridgeMap({
  ngoLocation,
  donations = [],
  selectedDonation = null,
  routeInfo = null,
  onSelectDonation,
}) {
  const mapContainerRef = useRef(null);
  const googleMapRef = useRef(null);
  const googleOverlaysRef = useRef([]);

  const leafletContainerRef = useRef(null);
  const leafletMapRef = useRef(null);
  const leafletLayerRef = useRef(null);

  const [mapsConfig, setMapsConfig] = useState({
    loading: true,
    configured: false,
    message: '',
    scriptUrl: '',
  });
  const [mapsSdkReady, setMapsSdkReady] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadConfig() {
      const token = localStorage.getItem('foodbridge_token');
      if (!token) {
        if (active) {
          setMapsConfig({
            loading: false,
            configured: false,
            message: '',
            scriptUrl: '',
          });
        }
        return;
      }

      try {
        const res = await locationAPI.getMapsConfig();
        if (!active) return;
        const configured = Boolean(res.data?.configured);
        setMapsConfig({
          loading: false,
          configured,
          message: res.data?.message || '',
          scriptUrl: res.data?.scriptUrl || '',
        });
        if (configured && res.data?.scriptUrl) {
          await loadGoogleMapsScript(res.data.scriptUrl);
          if (active) setMapsSdkReady(true);
        }
      } catch {
        if (active) {
          setMapsConfig({
            loading: false,
            configured: false,
            message: '',
            scriptUrl: '',
          });
        }
      }
    }
    loadConfig();
    return () => {
      active = false;
    };
  }, []);

  // Google Maps mode when GOOGLE_MAPS_API_KEY is configured
  useEffect(() => {
    if (!mapsConfig.configured || !mapsSdkReady || !mapContainerRef.current || !window.google?.maps) return;

    const maps = window.google.maps;
    const firstGeo = donations.find((d) => d.latitude != null && d.longitude != null);
    const center = ngoLocation
      ? { lat: ngoLocation.latitude, lng: ngoLocation.longitude }
      : selectedDonation?.latitude != null
      ? { lat: selectedDonation.latitude, lng: selectedDonation.longitude }
      : firstGeo
      ? { lat: firstGeo.latitude, lng: firstGeo.longitude }
      : { lat: 12.9716, lng: 77.5946 };

    if (!googleMapRef.current) {
      googleMapRef.current = new maps.Map(mapContainerRef.current, {
        center,
        zoom: 12,
        mapTypeControl: false,
        streetViewControl: false,
      });
    }

    const map = googleMapRef.current;
    googleOverlaysRef.current.forEach((item) => item.setMap(null));
    googleOverlaysRef.current = [];

    const bounds = new maps.LatLngBounds();
    let hasBounds = false;

    if (ngoLocation?.latitude != null && ngoLocation?.longitude != null) {
      const ngoPos = { lat: ngoLocation.latitude, lng: ngoLocation.longitude };
      const ngoMarker = new maps.Marker({
        position: ngoPos,
        map,
        title: 'Your NGO Location',
        label: { text: 'NGO', color: '#ffffff', fontWeight: 'bold', fontSize: '11px' },
        icon: {
          path: maps.SymbolPath.CIRCLE,
          scale: 13,
          fillColor: '#1565c0',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        },
      });
      googleOverlaysRef.current.push(ngoMarker);
      bounds.extend(ngoPos);
      hasBounds = true;
    }

    donations.forEach((d) => {
      if (d.latitude == null || d.longitude == null) return;
      const pos = { lat: d.latitude, lng: d.longitude };
      const isSelected = selectedDonation?.id === d.id;
      const marker = new maps.Marker({
        position: pos,
        map,
        title: `${d.foodName} (${d.donorOrganization})`,
        icon: {
          path: maps.SymbolPath.CIRCLE,
          scale: isSelected ? 12 : 9,
          fillColor: isSelected ? '#e65100' : '#1b5e20',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        },
      });

      const infoWindow = new maps.InfoWindow({
        content: `<div style="font-family:Inter,sans-serif;max-width:220px;">
          <strong>${d.foodName}</strong><br/>
          <span>${d.donorOrganization}</span><br/>
          <small>${d.quantity} ${d.unit} • ${d.city}</small>
        </div>`,
      });

      marker.addListener('click', () => {
        infoWindow.open(map, marker);
        if (onSelectDonation) onSelectDonation(d);
      });

      googleOverlaysRef.current.push(marker);
      bounds.extend(pos);
      hasBounds = true;
    });

    if (routeInfo?.path && routeInfo.path.length > 1) {
      const routePolyline = new maps.Polyline({
        path: routeInfo.path,
        geodesic: true,
        strokeColor: '#1b5e20',
        strokeOpacity: 0.9,
        strokeWeight: 5,
      });
      routePolyline.setMap(map);
      googleOverlaysRef.current.push(routePolyline);
      routeInfo.path.forEach((pt) => {
        bounds.extend(pt);
        hasBounds = true;
      });
    }

    if (hasBounds) map.fitBounds(bounds);
  }, [mapsConfig.configured, mapsSdkReady, ngoLocation, donations, selectedDonation, routeInfo, onSelectDonation]);

  // OpenStreetMap + Leaflet live interactive fallback when Google Maps key is not set
  useEffect(() => {
    if (mapsConfig.loading || mapsConfig.configured || !leafletContainerRef.current) return;

    if (!leafletMapRef.current) {
      leafletMapRef.current = L.map(leafletContainerRef.current).setView([12.9716, 77.5946], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(leafletMapRef.current);
      leafletLayerRef.current = L.layerGroup().addTo(leafletMapRef.current);
    }

    const map = leafletMapRef.current;
    const layer = leafletLayerRef.current;
    layer.clearLayers();

    const pts = [];

    if (ngoLocation?.latitude != null && ngoLocation?.longitude != null) {
      const pos = [ngoLocation.latitude, ngoLocation.longitude];
      pts.push(pos);
      L.marker(pos, { icon: createLeafletBadgeIcon('NGO', '#1565c0') })
        .bindPopup('<strong>Your NGO Location</strong>')
        .addTo(layer);
    }

    donations.forEach((d) => {
      if (d.latitude == null || d.longitude == null) return;
      const pos = [d.latitude, d.longitude];
      pts.push(pos);
      const isSelected = selectedDonation?.id === d.id;
      const marker = L.marker(pos, {
        icon: createLeafletBadgeIcon(`${d.quantity} ${d.unit}`, isSelected ? '#e65100' : '#1b5e20'),
      });
      marker.bindPopup(
        `<strong>${d.foodName}</strong><br/>${d.donorOrganization}<br/>${d.quantity} ${d.unit} • ${d.city}`
      );
      marker.on('click', () => {
        if (onSelectDonation) onSelectDonation(d);
      });
      marker.addTo(layer);
    });

    if (routeInfo?.path && routeInfo.path.length > 1) {
      const polyPts = routeInfo.path.map((p) => [p.lat, p.lng]);
      L.polyline(polyPts, { color: '#1b5e20', weight: 4, dashArray: '6 6' }).addTo(layer);
      polyPts.forEach((pt) => pts.push(pt));
    }

    if (pts.length > 0) {
      map.fitBounds(L.latLngBounds(pts), { padding: [36, 36], maxZoom: 14 });
    }
  }, [mapsConfig.loading, mapsConfig.configured, ngoLocation, donations, selectedDonation, routeInfo, onSelectDonation]);

  useEffect(() => {
    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  const navUrl =
    routeInfo?.googleMapsNavigationUrl ||
    (selectedDonation?.latitude != null && selectedDonation?.longitude != null
      ? buildGoogleMapsNavigationUrl(
          ngoLocation?.latitude,
          ngoLocation?.longitude,
          selectedDonation.latitude,
          selectedDonation.longitude
        )
      : null);

  return (
    <div className="card" style={{ marginBottom: 24 }}>
      <div className="card-body">
        <div className="page-header" style={{ marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: '1.18rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <MapPin size={19} color="var(--primary)" />
              Live GPS Map &amp; Route Navigation
            </h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginTop: 2 }}>
              Blue marker: NGO GPS location • Green/Orange markers: Donor food locations
            </p>
          </div>

          {navUrl && (
            <a
              href={navUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm"
            >
              <Navigation size={15} />
              Navigate in Google Maps
            </a>
          )}
        </div>

        {(selectedDonation || routeInfo) && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 12,
              alignItems: 'center',
              padding: '12px 14px',
              background: 'var(--accent-soft)',
              borderRadius: 10,
              marginBottom: 14,
              border: '1px solid #c3e2c6',
            }}
          >
            {selectedDonation && (
              <span style={{ fontWeight: 700, color: 'var(--primary)' }}>
                Selected Donor: {selectedDonation.donorOrganization} ({selectedDonation.foodName})
              </span>
            )}
            {(routeInfo?.distanceText || selectedDonation?.distanceText) && (
              <span className="badge badge-available">
                <RouteIcon size={13} />{' '}
                {routeInfo?.distanceText || selectedDonation?.distanceText}
              </span>
            )}
            {(routeInfo?.durationText || selectedDonation?.estimatedTravelTime) && (
              <span className="badge badge-accepted">
                <Clock size={13} /> Est. Travel:{' '}
                {routeInfo?.durationText || selectedDonation?.estimatedTravelTime}
              </span>
            )}
          </div>
        )}

        {mapsConfig.configured ? (
          <div
            ref={mapContainerRef}
            style={{
              width: '100%',
              height: 360,
              borderRadius: 12,
              border: '1px solid var(--border)',
              background: '#e9f2ea',
            }}
          />
        ) : (
          <div
            ref={leafletContainerRef}
            style={{
              width: '100%',
              height: 360,
              borderRadius: 12,
              border: '1px solid var(--border)',
              zIndex: 1,
            }}
          />
        )}

        {routeInfo?.steps && routeInfo.steps.length > 0 && (
          <details style={{ marginTop: 14 }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600, color: 'var(--primary)' }}>
              View Best Driving Route Steps ({routeInfo.steps.length} steps)
            </summary>
            <ol style={{ marginTop: 8, paddingLeft: 20, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              {routeInfo.steps.map((step, i) => (
                <li key={i} style={{ marginBottom: 4 }}>
                  {step}
                </li>
              ))}
            </ol>
          </details>
        )}
      </div>
    </div>
  );
}
