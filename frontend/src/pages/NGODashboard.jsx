import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  Truck,
  Clock,
  ShieldCheck,
  Search,
  Edit,
  AlertCircle,
  XCircle,
  LocateFixed,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import {
  extractErrorMessage,
  getStoredUser,
  locationAPI,
  ngosAPI,
  requestsAPI,
  setStoredAuth,
} from '../services/api';
import { getCurrentBrowserLocation } from '../services/geolocation';
import { useLiveRefresh } from '../services/realtime';

export default function NGODashboard({ user }) {
  const currentUser = user || getStoredUser();
  const [profile, setProfile] = useState(null);
  const [requests, setRequests] = useState([]);
  const [tab, setTab] = useState('ACTIVE');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [profRes, reqRes] = await Promise.all([
        ngosAPI.getProfile(),
        requestsAPI.getAll(),
      ]);
      setProfile(profRes.data);
      setProfileForm({
        organizationName: profRes.data.organizationName || '',
        address: profRes.data.address || '',
        city: profRes.data.city || '',
        phone: profRes.data.phone || '',
        capacityPerDay: profRes.data.capacityPerDay || 100,
        serviceAreas: profRes.data.serviceAreas || '',
        preferredCategories: profRes.data.preferredCategories || '',
      });
      setRequests(reqRes.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load NGO dashboard.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useLiveRefresh(loadData);

  const handleStatusChange = async (requestId, status, defaultNote) => {
    setError('');
    setSuccess('');
    try {
      await requestsAPI.updateStatus(requestId, {
        status,
        pickupNotes: defaultNote,
        remarks: `NGO updated status to ${status}`,
      });
      setSuccess(`Donation request updated to ${status}.`);
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not update request status.'));
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setError('');
    setSuccess('');
    try {
      const res = await ngosAPI.updateProfile({
        ...profileForm,
        capacityPerDay: Number(profileForm.capacityPerDay) || 100,
      });
      setProfile(res.data);
      setEditingProfile(false);
      setSuccess('NGO profile updated successfully.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update NGO profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdateNgoGps = async () => {
    setError('');
    setSuccess('');
    setGpsLoading(true);
    try {
      const coords = await getCurrentBrowserLocation();
      await locationAPI.updateNgoLocation({
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
      setProfile((prev) =>
        prev ? { ...prev, latitude: coords.latitude, longitude: coords.longitude } : prev
      );
      if (currentUser) {
        setStoredAuth({
          ...currentUser,
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
      }
      setSuccess(`NGO GPS location updated (${coords.latitude}, ${coords.longitude}).`);
    } catch (err) {
      setError(extractErrorMessage(err, err.message || 'Unable to update NGO GPS location.'));
    } finally {
      setGpsLoading(false);
    }
  };

  const activeRequests = requests.filter((r) =>
    ['PENDING', 'ACCEPTED', 'PICKED_UP'].includes(r.status)
  );
  const completedRequests = requests.filter((r) => r.status === 'DELIVERED');
  const historyRequests = requests.filter((r) =>
    ['DELIVERED', 'REJECTED', 'CANCELLED'].includes(r.status)
  );

  const visibleRequests = tab === 'ACTIVE' ? activeRequests : historyRequests;

  return (
    <div className="dashboard-layout">
      <Sidebar user={currentUser} />
      <div className="dashboard-main">
        <div className="page-header">
          <div>
            <h1 className="page-title">NGO Dashboard</h1>
            <p className="page-subtitle">
              Manage food rescue requests, update pickup milestones, and view completed deliveries.
            </p>
          </div>
          <Link to="/available-donations" className="btn btn-primary">
            <Search size={17} /> Find Available Food
          </Link>
        </div>

        {profile && !profile.verified && (
          <div className="alert alert-warning">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Your NGO account is currently <strong>pending admin verification</strong>. You can
              browse available donations, and an administrator must verify your NGO before you can
              accept pickups.
            </span>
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
            <span>Loading NGO portal...</span>
          </div>
        ) : (
          <>
            {/* Stat Cards */}
            <div className="grid-4" style={{ marginBottom: 24 }}>
              <div className="stat-card">
                <div className="stat-icon">
                  <Clock size={22} />
                </div>
                <div>
                  <div className="stat-value">
                    {requests.filter((r) => r.status === 'PENDING').length}
                  </div>
                  <div className="stat-label">Pending Requests</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">
                  <Truck size={22} />
                </div>
                <div>
                  <div className="stat-value">
                    {requests.filter((r) => ['ACCEPTED', 'PICKED_UP'].includes(r.status)).length}
                  </div>
                  <div className="stat-label">Active Pickups</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">
                  <CheckCircle2 size={22} />
                </div>
                <div>
                  <div className="stat-value">{completedRequests.length}</div>
                  <div className="stat-label">Completed Deliveries</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">
                  <ShieldCheck size={22} />
                </div>
                <div>
                  <div className="stat-value">{profile?.capacityPerDay || 0}</div>
                  <div className="stat-label">Daily Capacity (Meals)</div>
                </div>
              </div>
            </div>

            {/* NGO Profile Card */}
            {profile && (
              <div className="card" style={{ marginBottom: 24 }}>
                <div className="card-body">
                  <div className="page-header" style={{ marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Building2 size={22} color="var(--primary)" />
                      <div>
                        <h2 style={{ fontSize: '1.18rem' }}>{profile.organizationName}</h2>
                        <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                          Reg No: {profile.registrationNumber} • {profile.city}
                        </span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span
                        className={`badge ${
                          profile.verified ? 'badge-verified' : 'badge-pending'
                        }`}
                      >
                        {profile.verified ? 'Verified NGO' : 'Pending Verification'}
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={handleUpdateNgoGps}
                        disabled={gpsLoading}
                      >
                        <LocateFixed size={14} /> {gpsLoading ? 'Updating GPS...' : 'Update GPS Location'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setEditingProfile(true)}
                      >
                        <Edit size={14} /> Edit Profile
                      </button>
                    </div>
                  </div>
                  <div className="grid-3" style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    <div>
                      <strong>Address:</strong> {profile.address}
                    </div>
                    <div>
                      <strong>Service Areas:</strong> {profile.serviceAreas || 'All city zones'}
                    </div>
                    <div>
                      <strong>Preferred Categories:</strong>{' '}
                      {profile.preferredCategories || 'All categories'}
                    </div>
                  </div>
                  <div style={{ marginTop: 10, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    <strong>Saved NGO GPS:</strong>{' '}
                    {profile.latitude != null && profile.longitude != null
                      ? `${profile.latitude}, ${profile.longitude}`
                      : 'Not set yet (click Update GPS Location to enable nearby food matching)'}
                  </div>
                </div>
              </div>
            )}

            {/* Requests Tabs */}
            <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
              <button
                type="button"
                className={`btn btn-sm ${tab === 'ACTIVE' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setTab('ACTIVE')}
              >
                Active &amp; Pending Requests ({activeRequests.length})
              </button>
              <button
                type="button"
                className={`btn btn-sm ${tab === 'COMPLETED' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setTab('COMPLETED')}
              >
                Completed &amp; Past Donations ({historyRequests.length})
              </button>
            </div>

            {visibleRequests.length === 0 ? (
              <div className="card">
                <div className="card-body" style={{ textAlign: 'center', padding: 36 }}>
                  <p style={{ color: 'var(--text-muted)', marginBottom: 14 }}>
                    {tab === 'ACTIVE'
                      ? 'No active donation requests right now. Browse available donations to claim surplus food.'
                      : 'No completed deliveries recorded yet.'}
                  </p>
                  <Link to="/available-donations" className="btn btn-primary btn-sm">
                    Browse Available Donations
                  </Link>
                </div>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Food Donation</th>
                      <th>Donor &amp; Location</th>
                      <th>Pickup Window</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRequests.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <Link
                            to={`/donations/${r.donationId}`}
                            style={{ fontWeight: 700, color: 'var(--primary)' }}
                          >
                            {r.foodName}
                          </Link>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            {r.quantity} {r.unit} • {r.category}
                          </div>
                        </td>
                        <td>
                          <div>{r.donorOrganization}</div>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            {r.location} • {r.donorPhone}
                          </div>
                        </td>
                        <td>
                          <div>{r.pickupTime}</div>
                          {r.aiPriority && (
                            <span className={`badge badge-${r.aiPriority.toLowerCase()}`}>
                              AI: {r.aiPriority}
                            </span>
                          )}
                        </td>
                        <td>
                          <span className={`badge badge-${r.status.toLowerCase()}`}>
                            {r.status}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {r.status === 'PENDING' && (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() =>
                                    handleStatusChange(r.id, 'ACCEPTED', 'Accepted by NGO')
                                  }
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={() =>
                                    handleStatusChange(r.id, 'REJECTED', 'Unable to accommodate')
                                  }
                                >
                                  <XCircle size={13} /> Reject
                                </button>
                              </>
                            )}
                            {r.status === 'ACCEPTED' && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() =>
                                  handleStatusChange(
                                    r.id,
                                    'PICKED_UP',
                                    'Picked up from donor location'
                                  )
                                }
                              >
                                <Truck size={13} /> Mark Picked Up
                              </button>
                            )}
                            {(r.status === 'ACCEPTED' || r.status === 'PICKED_UP') && (
                              <button
                                type="button"
                                className="btn btn-accent btn-sm"
                                onClick={() =>
                                  handleStatusChange(
                                    r.id,
                                    'DELIVERED',
                                    'Food delivered safely to beneficiaries'
                                  )
                                }
                              >
                                <CheckCircle2 size={13} /> Mark Delivered
                              </button>
                            )}
                            <Link
                              to={`/donations/${r.donationId}`}
                              className="btn btn-secondary btn-sm"
                            >
                              Details
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* Edit Profile Modal */}
        {editingProfile && (
          <div className="modal-backdrop">
            <div className="modal-box">
              <div className="page-header" style={{ marginBottom: 16 }}>
                <h2 style={{ fontSize: '1.25rem' }}>Update NGO Profile</h2>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setEditingProfile(false)}
                >
                  Close
                </button>
              </div>
              <form onSubmit={handleSaveProfile} className="form-grid">
                <div className="form-group full">
                  <label className="form-label">Organization Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profileForm.organizationName}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, organizationName: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profileForm.city}
                    onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group full">
                  <label className="form-label">Address</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profileForm.address}
                    onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Daily Capacity (Meals)</label>
                  <input
                    type="number"
                    min={1}
                    className="form-control"
                    value={profileForm.capacityPerDay}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, capacityPerDay: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Service Areas</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profileForm.serviceAreas}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, serviceAreas: e.target.value }))
                    }
                  />
                </div>
                <div className="form-group full">
                  <label className="form-label">Preferred Food Categories</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profileForm.preferredCategories}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, preferredCategories: e.target.value }))
                    }
                  />
                </div>
                <div className="form-group full" style={{ marginTop: 8 }}>
                  <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                    {savingProfile ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
