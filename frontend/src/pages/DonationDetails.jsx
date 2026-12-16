import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Clock,
  Package,
  Phone,
  Building2,
  Sparkles,
  HandHeart,
  AlertCircle,
  CheckCircle2,
  History,
  Navigation,
  LocateFixed,
} from 'lucide-react';
import FoodBridgeMap from '../components/FoodBridgeMap';
import {
  aiAPI,
  donationsAPI,
  extractErrorMessage,
  getDonationImageUrl,
  getStoredUser,
  locationAPI,
  requestsAPI,
} from '../services/api';
import {
  buildGoogleMapsNavigationUrl,
  getCurrentBrowserLocation,
} from '../services/geolocation';
import { useLiveRefresh } from '../services/realtime';
import { formatTimeRemaining } from '../utils/timeUtils';

export default function DonationDetails({ user }) {
  const { id } = useParams();
  const currentUser = user || getStoredUser();
  const [donation, setDonation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [claimLoading, setClaimLoading] = useState(false);
  const [routeLoading, setRouteLoading] = useState(false);
  const [myGps, setMyGps] = useState(
    currentUser?.latitude != null && currentUser?.longitude != null
      ? { latitude: currentUser.latitude, longitude: currentUser.longitude }
      : null
  );
  const [routeInfo, setRouteInfo] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [aiPriorityResult, setAiPriorityResult] = useState(null);

  const loadDonation = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await donationsAPI.getById(id);
      setDonation(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load donation details.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDonation();
  }, [id]);

  useLiveRefresh(loadDonation);

  const handleAnalyzePriority = async () => {
    setError('');
    setSuccess('');
    setAiLoading(true);
    try {
      const res = await aiAPI.analyzePriority({ donationId: Number(id) });
      setAiPriorityResult(res.data);
      setSuccess('AI donation priority analyzed and updated.');
      loadDonation();
    } catch (err) {
      setError(
        extractErrorMessage(
          err,
          'Google Gemini API key is not configured on the backend server.'
        )
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleClaim = async () => {
    setError('');
    setSuccess('');
    setClaimLoading(true);
    try {
      await requestsAPI.create({
        donationId: Number(id),
        initialStatus: 'ACCEPTED',
        notes: 'Accepted from Donation Details view.',
      });
      setSuccess('You have claimed this food donation! Check your NGO Dashboard to manage pickup.');
      loadDonation();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to claim donation.'));
    } finally {
      setClaimLoading(false);
    }
  };

  const handleCalculateRoute = async () => {
    setError('');
    setRouteLoading(true);
    try {
      const coords = await getCurrentBrowserLocation();
      const loc = { latitude: coords.latitude, longitude: coords.longitude };
      setMyGps(loc);
      const res = await locationAPI.getRoute({
        originLat: loc.latitude,
        originLng: loc.longitude,
        donationId: Number(id),
      });
      setRouteInfo(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, err.message || 'Unable to compute route.'));
    } finally {
      setRouteLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container section">
        <div className="spinner-wrap">
          <div className="spinner" />
          <span>Loading donation details...</span>
        </div>
      </div>
    );
  }

  if (!donation) {
    return (
      <div className="container section">
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{error || 'Donation not found.'}</span>
        </div>
        <Link to="/available-donations" className="btn btn-secondary">
          <ArrowLeft size={16} /> Back to Donations
        </Link>
      </div>
    );
  }

  const canClaim =
    currentUser?.role === 'NGO' &&
    (donation.status === 'AVAILABLE' || donation.status === 'REQUESTED');

  return (
    <div className="section" style={{ paddingTop: 32 }}>
      <div className="container">
        <div style={{ marginBottom: 18 }}>
          <Link to="/available-donations" className="btn btn-secondary btn-sm">
            <ArrowLeft size={15} /> Back to Available Food
          </Link>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="alert alert-success">
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{success}</span>
          </div>
        )}

        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card" style={{ overflow: 'hidden' }}>
            <img
              src={getDonationImageUrl(donation.imageUrl)}
              alt={donation.foodName}
              style={{ width: '100%', maxHeight: 380, objectFit: 'cover' }}
            />
            <div className="card-body">
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                <span className={`badge badge-${donation.status.toLowerCase()}`}>
                  {donation.status}
                </span>
                <span className="badge badge-neutral">{donation.category}</span>
                {donation.aiPriority && (
                  <span className={`badge badge-${donation.aiPriority.toLowerCase()}`}>
                    AI Priority: {donation.aiPriority}
                  </span>
                )}
              </div>

              <h1 style={{ fontSize: '1.75rem', marginBottom: 10 }}>{donation.foodName}</h1>
              <p style={{ color: 'var(--text-muted)', marginBottom: 18 }}>{donation.description}</p>

              <div className="donation-meta" style={{ fontSize: '0.94rem', gap: 10 }}>
                <div className="meta-row">
                  <Package size={17} color="var(--primary)" />
                  <span>
                    <strong>Quantity:</strong> {donation.quantity} {donation.unit}
                  </span>
                </div>
                <div className="meta-row">
                  <MapPin size={17} color="var(--primary)" />
                  <span>
                    <strong>Location:</strong> {donation.location}, {donation.city}
                  </span>
                </div>
                <div className="meta-row">
                  <Clock size={17} color="var(--primary)" />
                  <span>
                    <strong>Pickup Window:</strong> {donation.pickupTime}
                  </span>
                </div>
                <div className="meta-row">
                  <Clock size={17} color="var(--danger)" />
                  <span>
                    <strong>Best Before:</strong> {new Date(donation.expiryDate).toLocaleString()}
                  </span>
                  {formatTimeRemaining(donation.expiryDate) && (
                    <span className={`countdown-pill ${formatTimeRemaining(donation.expiryDate).urgent ? 'urgent' : ''}`}>
                      ⏱ {formatTimeRemaining(donation.expiryDate).text}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Donor Details & Actions */}
            <div className="card">
              <div className="card-body">
                <h2 style={{ fontSize: '1.15rem', marginBottom: 12 }}>Donor &amp; Pickup Actions</h2>
                <div className="donation-meta" style={{ gap: 8, marginBottom: 16 }}>
                  <div className="meta-row">
                    <Building2 size={16} color="var(--primary)" />
                    <span>
                      <strong>{donation.donorOrganization}</strong> ({donation.donorType})
                    </span>
                  </div>
                  <div className="meta-row">
                    <Phone size={16} color="var(--primary)" />
                    <span>{donation.donorPhone}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {canClaim && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleClaim}
                      disabled={claimLoading}
                    >
                      <HandHeart size={17} />
                      {claimLoading ? 'Claiming...' : 'Accept & Claim Donation'}
                    </button>
                  )}

                  {currentUser && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleAnalyzePriority}
                      disabled={aiLoading}
                    >
                      <Sparkles size={16} />
                      {aiLoading ? 'Analyzing...' : 'Run AI Priority Check'}
                    </button>
                  )}

                  {currentUser?.role === 'DONOR' && (
                    <Link
                      to={`/ai-recommendations?donationId=${donation.id}`}
                      className="btn btn-primary"
                    >
                      <Sparkles size={16} /> AI Match NGOs
                    </Link>
                  )}

                  {donation.latitude != null && donation.longitude != null && currentUser && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleCalculateRoute}
                      disabled={routeLoading}
                    >
                      <LocateFixed size={16} />
                      {routeLoading ? 'Calculating Route...' : 'Calculate Route from My GPS'}
                    </button>
                  )}

                  {donation.latitude != null && donation.longitude != null && (
                    <a
                      href={buildGoogleMapsNavigationUrl(
                        myGps?.latitude,
                        myGps?.longitude,
                        donation.latitude,
                        donation.longitude
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary"
                    >
                      <Navigation size={16} /> Navigate in Google Maps
                    </a>
                  )}
                </div>
              </div>
            </div>

            {donation.latitude != null && donation.longitude != null && currentUser && (
              <FoodBridgeMap
                ngoLocation={myGps}
                donations={[donation]}
                selectedDonation={donation}
                routeInfo={routeInfo}
              />
            )}

            {/* AI Priority Assessment */}
            {(donation.aiPriority || aiPriorityResult) && (
              <div className="card" style={{ borderColor: '#b7dfb9', background: '#f8fcf8' }}>
                <div className="card-body">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <Sparkles size={18} color="var(--primary)" />
                    <h3 style={{ fontSize: '1.05rem' }}>AI Donation Priority Assessment</h3>
                  </div>
                  <div style={{ marginBottom: 8 }}>
                    <span
                      className={`badge badge-${(
                        aiPriorityResult?.priority ||
                        donation.aiPriority ||
                        'medium'
                      ).toLowerCase()}`}
                    >
                      Priority: {aiPriorityResult?.priority || donation.aiPriority}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)' }}>
                    {aiPriorityResult?.reason || donation.aiPriorityReason}
                  </p>
                  {aiPriorityResult?.recommendedAction && (
                    <p style={{ fontSize: '0.88rem', color: 'var(--primary)', marginTop: 8, fontWeight: 600 }}>
                      Recommended Action: {aiPriorityResult.recommendedAction}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Status Timeline */}
            <div className="card">
              <div className="card-body">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                  <History size={18} color="var(--primary)" />
                  <h2 style={{ fontSize: '1.15rem' }}>Donation Status History</h2>
                </div>
                {!donation.statusHistory || donation.statusHistory.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    No status updates recorded yet.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {donation.statusHistory.map((h) => (
                      <div
                        key={h.id}
                        style={{
                          padding: '10px 14px',
                          background: 'var(--bg)',
                          borderRadius: 10,
                          borderLeft: '4px solid var(--primary)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '0.9rem' }}>
                            {h.oldStatus ? `${h.oldStatus} → ${h.newStatus}` : h.newStatus}
                          </strong>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {new Date(h.changedAt).toLocaleString()}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 3 }}>
                          {h.remarks} • by {h.changedByName}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
