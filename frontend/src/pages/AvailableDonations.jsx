import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Clock,
  Package,
  AlertCircle,
  CheckCircle2,
  HandHeart,
  Eye,
  LocateFixed,
  Navigation,
  Route as RouteIcon,
  Building2,
} from 'lucide-react';
import FoodBridgeMap from '../components/FoodBridgeMap';
import {
  donationsAPI,
  extractErrorMessage,
  getDonationImageUrl,
  getStoredUser,
  locationAPI,
  ngosAPI,
  requestsAPI,
  setStoredAuth,
} from '../services/api';
import {
  buildGoogleMapsNavigationUrl,
  getCurrentBrowserLocation,
} from '../services/geolocation';
import { useLiveRefresh } from '../services/realtime';
import { formatTimeRemaining } from '../utils/timeUtils';

const CATEGORIES = [
  'Cooked Meals',
  'Bakery',
  'Fruits & Vegetables',
  'Packaged Food',
  'Grains & Staples',
  'Dairy',
  'Beverages',
];

export default function AvailableDonations({ user }) {
  const currentUser = user || getStoredUser();
  const isNgo = currentUser?.role === 'NGO';

  const [donations, setDonations] = useState([]);
  const [nearbyDonors, setNearbyDonors] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    location: '',
    category: '',
    status: 'AVAILABLE',
  });
  const [radiusKm, setRadiusKm] = useState(50);
  const [nearbyMode, setNearbyMode] = useState(isNgo);
  const [ngoLocation, setNgoLocation] = useState(
    currentUser?.latitude != null && currentUser?.longitude != null
      ? { latitude: currentUser.latitude, longitude: currentUser.longitude }
      : null
  );
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);

  const [loading, setLoading] = useState(true);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [claimingId, setClaimingId] = useState(null);
  const [error, setError] = useState('');
  const [gpsError, setGpsError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchAllDonations = async (overrideFilters = filters) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (overrideFilters.search.trim()) params.search = overrideFilters.search.trim();
      if (overrideFilters.location.trim()) params.location = overrideFilters.location.trim();
      if (overrideFilters.category) params.category = overrideFilters.category;
      if (overrideFilters.status && overrideFilters.status !== 'ALL') {
        params.status = overrideFilters.status;
      }
      const res = await donationsAPI.getAll(params);
      const list = res.data || [];
      setDonations(list);
      if (list.length > 0 && !selectedDonation) {
        const firstGeo = list.find((d) => d.latitude != null && d.longitude != null);
        if (firstGeo) setSelectedDonation(firstGeo);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load donations.'));
    } finally {
      setLoading(false);
    }
  };

  const fetchNearbyData = async (coords, radius = radiusKm, overrideFilters = filters) => {
    if (!coords?.latitude || !coords?.longitude) return;
    setLoading(true);
    setError('');
    try {
      const params = {
        lat: coords.latitude,
        lng: coords.longitude,
        radiusKm: radius,
      };
      if (overrideFilters.category) params.category = overrideFilters.category;
      if (overrideFilters.search.trim()) params.search = overrideFilters.search.trim();

      const requests = [locationAPI.getNearbyDonations(params)];
      if (isNgo || currentUser?.role === 'ADMIN') {
        requests.push(
          locationAPI.getNearbyDonors({
            lat: coords.latitude,
            lng: coords.longitude,
            radiusKm: radius,
          })
        );
      }

      const [donRes, donorRes] = await Promise.all(requests);
      const nearbyList = donRes.data || [];
      setDonations(nearbyList);
      if (donorRes) setNearbyDonors(donorRes.data || []);

      if (nearbyList.length > 0) {
        setSelectedDonation(nearbyList[0]);
        loadRouteForDonation(nearbyList[0], coords);
      } else {
        setSelectedDonation(null);
        setRouteInfo(null);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load nearby donations.'));
    } finally {
      setLoading(false);
    }
  };

  const loadRouteForDonation = async (donation, originCoords = ngoLocation) => {
    if (!donation || donation.latitude == null || donation.longitude == null) return;
    if (!originCoords?.latitude || !originCoords?.longitude) {
      setSelectedDonation(donation);
      setRouteInfo(null);
      return;
    }

    setSelectedDonation(donation);
    try {
      const res = await locationAPI.getRoute({
        originLat: originCoords.latitude,
        originLng: originCoords.longitude,
        donationId: donation.id,
      });
      setRouteInfo(res.data);
    } catch (err) {
      setGpsError(extractErrorMessage(err, 'Unable to compute driving route.'));
    }
  };

  const handleUseCurrentGps = async (saveToNgoProfile = isNgo) => {
    setGpsError('');
    setGpsLoading(true);
    try {
      const coords = await getCurrentBrowserLocation();
      const loc = { latitude: coords.latitude, longitude: coords.longitude };
      setNgoLocation(loc);
      setNearbyMode(true);

      if (saveToNgoProfile) {
        await locationAPI.updateNgoLocation(loc);
        if (currentUser) {
          setStoredAuth({ ...currentUser, ...loc });
        }
      }

      await fetchNearbyData(loc, radiusKm, filters);
      setSuccess(`GPS location updated (${coords.latitude}, ${coords.longitude}). Showing nearby donations.`);
    } catch (err) {
      setGpsError(err.message || 'Could not retrieve GPS location.');
      setNearbyMode(false);
      await fetchAllDonations(filters);
    } finally {
      setGpsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function init() {
      if (isNgo) {
        try {
          const prof = await ngosAPI.getProfile();
          if (!active) return;
          if (prof.data?.latitude != null && prof.data?.longitude != null) {
            const saved = { latitude: prof.data.latitude, longitude: prof.data.longitude };
            setNgoLocation(saved);
            await fetchNearbyData(saved, radiusKm, filters);
            return;
          }
        } catch {
          // Fall through to browser geolocation prompt
        }
        if (active) {
          await handleUseCurrentGps(true);
        }
      } else {
        await fetchAllDonations(filters);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  useLiveRefresh(() => {
    if (nearbyMode && ngoLocation) {
      fetchNearbyData(ngoLocation, radiusKm, filters);
    } else {
      fetchAllDonations(filters);
    }
  });

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    if (nearbyMode && ngoLocation) {
      fetchNearbyData(ngoLocation, radiusKm, filters);
    } else {
      fetchAllDonations(filters);
    }
  };

  const handleReset = () => {
    const reset = { search: '', location: '', category: '', status: 'AVAILABLE' };
    setFilters(reset);
    if (nearbyMode && ngoLocation) {
      fetchNearbyData(ngoLocation, radiusKm, reset);
    } else {
      fetchAllDonations(reset);
    }
  };

  const handleClaim = async (donationId) => {
    setError('');
    setSuccess('');
    setClaimingId(donationId);
    try {
      await requestsAPI.create({
        donationId,
        initialStatus: 'ACCEPTED',
        notes: 'Claimed directly from Available Donations listing.',
      });
      setSuccess('Donation claimed and accepted! Manage pickup from your NGO Dashboard.');
      if (nearbyMode && ngoLocation) {
        fetchNearbyData(ngoLocation, radiusKm, filters);
      } else {
        fetchAllDonations(filters);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to claim this donation.'));
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <div className="section" style={{ paddingTop: 34 }}>
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Available Food Donations</h1>
            <p className="page-subtitle">
              Search surplus meals by location, food category, GPS distance, and driving route.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {currentUser && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleUseCurrentGps(isNgo)}
                disabled={gpsLoading}
              >
                <LocateFixed size={16} />
                {gpsLoading ? 'Locating...' : ngoLocation ? 'Refresh My GPS' : 'Use My GPS Location'}
              </button>
            )}
            {currentUser?.role === 'DONOR' && (
              <Link to="/add-donation" className="btn btn-primary">
                + Donate Food
              </Link>
            )}
          </div>
        </div>

        {/* GPS Nearby Controls for NGOs / Authenticated Users */}
        {currentUser && (
          <div
            className="card"
            style={{ marginBottom: 20, borderColor: nearbyMode ? '#b9dfc0' : 'var(--border)' }}
          >
            <div
              className="card-body"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '14px 18px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${nearbyMode ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    if (!ngoLocation) {
                      handleUseCurrentGps(isNgo);
                    } else {
                      setNearbyMode(true);
                      fetchNearbyData(ngoLocation, radiusKm, filters);
                    }
                  }}
                >
                  <MapPin size={15} /> Nearby GPS View
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${!nearbyMode ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    setNearbyMode(false);
                    fetchAllDonations(filters);
                  }}
                >
                  All Donations
                </button>
                {ngoLocation && (
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    Your GPS: <strong>{ngoLocation.latitude}, {ngoLocation.longitude}</strong>
                  </span>
                )}
              </div>

              {nearbyMode && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Radius:</label>
                  <select
                    className="form-control"
                    style={{ width: 120, padding: '6px 10px' }}
                    value={radiusKm}
                    onChange={(e) => {
                      const r = Number(e.target.value);
                      setRadiusKm(r);
                      if (ngoLocation) fetchNearbyData(ngoLocation, r, filters);
                    }}
                  >
                    <option value={10}>10 km</option>
                    <option value={25}>25 km</option>
                    <option value={50}>50 km</option>
                    <option value={100}>100 km</option>
                  </select>
                </div>
              )}
            </div>
          </div>
        )}

        {gpsError && (
          <div className="alert alert-warning">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{gpsError}</span>
          </div>
        )}

        {/* Interactive Google Map for NGOs / Nearby GPS Mode */}
        {(isNgo || nearbyMode) && (
          <FoodBridgeMap
            ngoLocation={ngoLocation}
            donations={donations}
            selectedDonation={selectedDonation}
            routeInfo={routeInfo}
            onSelectDonation={(don) => loadRouteForDonation(don)}
          />
        )}

        {/* Nearby Donors List for NGO */}
        {isNgo && nearbyMode && nearbyDonors.length > 0 && (
          <div className="card" style={{ marginBottom: 22 }}>
            <div className="card-body">
              <h2 style={{ fontSize: '1.1rem', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building2 size={18} color="var(--primary)" />
                Nearby Food Donors ({nearbyDonors.length})
              </h2>
              <div className="grid-3">
                {nearbyDonors.slice(0, 6).map((donor) => (
                  <div
                    key={donor.donorId}
                    style={{
                      padding: 14,
                      background: 'var(--bg)',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ fontWeight: 700 }}>{donor.organizationName}</div>
                    <div style={{ fontSize: '0.83rem', color: 'var(--text-muted)', marginTop: 3 }}>
                      {donor.address}, {donor.city}
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                      <span className="badge badge-available">{donor.distanceText}</span>
                      {donor.estimatedTravelTime && (
                        <span className="badge badge-accepted">{donor.estimatedTravelTime}</span>
                      )}
                      <span className="badge badge-neutral">
                        {donor.availableDonationsCount} active
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleFilterSubmit} className="filter-bar">
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              className="form-control"
              placeholder="Search food name or keyword..."
              value={filters.search}
              onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
            />
          </div>

          <input
            type="text"
            className="form-control"
            placeholder="Filter by city or location..."
            value={filters.location}
            onChange={(e) => setFilters((p) => ({ ...p, location: e.target.value }))}
            disabled={nearbyMode}
          />

          <select
            className="form-control"
            value={filters.category}
            onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value }))}
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn btn-primary">
              <Search size={16} /> Filter
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleReset}>
              Reset
            </button>
          </div>
        </form>

        {!nearbyMode && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
            {['AVAILABLE', 'REQUESTED', 'ALL'].map((st) => (
              <button
                key={st}
                type="button"
                className={`btn btn-sm ${filters.status === st ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  const next = { ...filters, status: st };
                  setFilters(next);
                  fetchAllDonations(next);
                }}
              >
                {st === 'ALL' ? 'All Statuses' : st}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="alert alert-success">
            <CheckCircle2 size={18} />
            <span>{success}</span>
          </div>
        )}

        {loading ? (
          <div className="spinner-wrap">
            <div className="spinner" />
            <span>Searching food donations...</span>
          </div>
        ) : donations.length === 0 ? (
          <div className="card">
            <div className="card-body" style={{ textAlign: 'center', padding: 44 }}>
              <h3 style={{ marginBottom: 8 }}>No Matching Food Donations Found</h3>
              <p style={{ color: 'var(--text-muted)' }}>
                {nearbyMode
                  ? 'No geotagged donations found within this radius. Try increasing the radius or switching to All Donations.'
                  : 'Try clearing your location or category filters to see all available food.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid-3">
            {donations.map((d) => {
              const canClaim =
                isNgo && (d.status === 'AVAILABLE' || d.status === 'REQUESTED');
              const hasGps = d.latitude != null && d.longitude != null;
              const navUrl = hasGps
                ? buildGoogleMapsNavigationUrl(
                    ngoLocation?.latitude,
                    ngoLocation?.longitude,
                    d.latitude,
                    d.longitude
                  )
                : null;
              const isSelected = selectedDonation?.id === d.id;

              return (
                <div
                  key={d.id}
                  className="donation-card"
                  style={isSelected ? { borderColor: 'var(--primary)', boxShadow: 'var(--shadow-md)' } : undefined}
                >
                  <div className="donation-img-wrap">
                    <img
                      src={getDonationImageUrl(d.imageUrl)}
                      alt={d.foodName}
                      className="donation-img"
                    />
                    <div className="donation-img-badges">
                      <span className={`badge badge-${d.status.toLowerCase()}`}>{d.status}</span>
                      {d.aiPriority && (
                        <span className={`badge badge-${d.aiPriority.toLowerCase()}`}>
                          AI: {d.aiPriority}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="donation-card-body">
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary)' }}>
                      {d.category}
                    </div>
                    <h3 className="donation-title">{d.foodName}</h3>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                      {d.description?.slice(0, 95)}
                      {d.description?.length > 95 ? '...' : ''}
                    </p>

                    {(d.distanceText || d.estimatedTravelTime) && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {d.distanceText && (
                          <span className="badge badge-available">
                            <RouteIcon size={12} /> {d.distanceText}
                          </span>
                        )}
                        {d.estimatedTravelTime && (
                          <span className="badge badge-accepted">
                            <Clock size={12} /> {d.estimatedTravelTime}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="donation-meta">
                      <div className="meta-row">
                        <Package size={15} />
                        <span>
                          {d.quantity} {d.unit} • {d.donorOrganization}
                        </span>
                      </div>
                      <div className="meta-row">
                        <MapPin size={15} />
                        <span>
                          {d.location} ({d.city})
                        </span>
                      </div>
                      <div className="meta-row">
                        <Clock size={15} />
                        <span>
                          Pickup: {d.pickupTime} • Expires:{' '}
                          {new Date(d.expiryDate).toLocaleString()}
                        </span>
                      </div>
                      {formatTimeRemaining(d.expiryDate) && (
                        <div>
                          <span className={`countdown-pill ${formatTimeRemaining(d.expiryDate).urgent ? 'urgent' : ''}`}>
                            ⏱ {formatTimeRemaining(d.expiryDate).text}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="donation-card-footer">
                      <Link to={`/donations/${d.id}`} className="btn btn-secondary btn-sm">
                        <Eye size={14} /> Details
                      </Link>
                      {hasGps && currentUser && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => loadRouteForDonation(d)}
                        >
                          <RouteIcon size={14} /> Route
                        </button>
                      )}
                      {navUrl && (
                        <a
                          href={navUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-secondary btn-sm"
                        >
                          <Navigation size={14} /> Navigate
                        </a>
                      )}
                      {canClaim && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={claimingId === d.id}
                          onClick={() => handleClaim(d.id)}
                        >
                          <HandHeart size={14} />
                          {claimingId === d.id ? 'Claiming...' : 'Accept'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
