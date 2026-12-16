import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  PlusCircle,
  CheckCircle2,
  Clock,
  Sparkles,
  AlertCircle,
  Utensils,
  LocateFixed,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import {
  donationsAPI,
  extractErrorMessage,
  getStoredUser,
  locationAPI,
  requestsAPI,
  setStoredAuth,
} from '../services/api';
import { getCurrentBrowserLocation } from '../services/geolocation';
import { useLiveRefresh } from '../services/realtime';

export default function DonorDashboard({ user }) {
  const currentUser = user || getStoredUser();
  const [donations, setDonations] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsCoords, setGpsCoords] = useState(
    currentUser?.latitude != null && currentUser?.longitude != null
      ? { latitude: currentUser.latitude, longitude: currentUser.longitude }
      : null
  );
  const [gpsMessage, setGpsMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [donRes, reqRes] = await Promise.all([
        donationsAPI.getMy(),
        requestsAPI.getAll(),
      ]);
      setDonations(donRes.data || []);
      setRequests(reqRes.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load donor dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useLiveRefresh(load);

  const totalCount = donations.length;
  const availableCount = donations.filter((d) => d.status === 'AVAILABLE').length;
  const activeCount = donations.filter((d) =>
    ['REQUESTED', 'ACCEPTED', 'PICKED_UP'].includes(d.status)
  ).length;
  const deliveredCount = donations.filter((d) => d.status === 'DELIVERED').length;

  const handleUpdateDonorGps = async () => {
    setError('');
    setGpsMessage('');
    setGpsLoading(true);
    try {
      const coords = await getCurrentBrowserLocation();
      await locationAPI.updateDonorLocation({
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
      setGpsCoords({ latitude: coords.latitude, longitude: coords.longitude });
      if (currentUser) {
        setStoredAuth({
          ...currentUser,
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
      }
      setGpsMessage(`Donor GPS location saved (${coords.latitude}, ${coords.longitude}).`);
    } catch (err) {
      setError(extractErrorMessage(err, err.message || 'Unable to update GPS location.'));
    } finally {
      setGpsLoading(false);
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar user={currentUser} />
      <div className="dashboard-main">
        <div className="page-header">
          <div>
            <h1 className="page-title">Donor Dashboard</h1>
            <p className="page-subtitle">
              Welcome back, {currentUser?.organizationName || currentUser?.fullName}. Manage your
              surplus food donations and track NGO pickups.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleUpdateDonorGps}
              disabled={gpsLoading}
            >
              <LocateFixed size={17} /> {gpsLoading ? 'Updating GPS...' : 'Update My GPS Location'}
            </button>
            <Link to="/ai-recommendations" className="btn btn-secondary">
              <Sparkles size={17} /> AI Match NGOs
            </Link>
            <Link to="/add-donation" className="btn btn-primary">
              <PlusCircle size={17} /> Add Donation
            </Link>
          </div>
        </div>

        {gpsMessage && (
          <div className="alert alert-success">
            <CheckCircle2 size={18} />
            <span>{gpsMessage}</span>
          </div>
        )}

        {gpsCoords && (
          <div style={{ marginBottom: 16, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            Saved Donor GPS: <strong>{gpsCoords.latitude}, {gpsCoords.longitude}</strong>
          </div>
        )}

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="spinner-wrap">
            <div className="spinner" />
            <span>Loading your donation overview...</span>
          </div>
        ) : (
          <>
            <div className="grid-4" style={{ marginBottom: 26 }}>
              <div className="stat-card">
                <div className="stat-icon">
                  <Package size={22} />
                </div>
                <div>
                  <div className="stat-value">{totalCount}</div>
                  <div className="stat-label">Total Donations</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">
                  <Utensils size={22} />
                </div>
                <div>
                  <div className="stat-value">{availableCount}</div>
                  <div className="stat-label">Available Now</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">
                  <Clock size={22} />
                </div>
                <div>
                  <div className="stat-value">{activeCount}</div>
                  <div className="stat-label">In Pickup Flow</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">
                  <CheckCircle2 size={22} />
                </div>
                <div>
                  <div className="stat-value">{deliveredCount}</div>
                  <div className="stat-label">Delivered Meals</div>
                </div>
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <div className="card-body">
                  <div className="page-header" style={{ marginBottom: 14 }}>
                    <h2 style={{ fontSize: '1.15rem' }}>Recent Donations</h2>
                    <Link to="/my-donations" className="btn btn-secondary btn-sm">
                      View All
                    </Link>
                  </div>

                  {donations.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)' }}>
                      You haven&apos;t added any donations yet. Click &ldquo;Add Donation&rdquo; to
                      get started.
                    </p>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Food Item</th>
                            <th>Qty</th>
                            <th>Status</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {donations.slice(0, 5).map((d) => (
                            <tr key={d.id}>
                              <td>
                                <strong>{d.foodName}</strong>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                  {d.category}
                                </div>
                              </td>
                              <td>
                                {d.quantity} {d.unit}
                              </td>
                              <td>
                                <span className={`badge badge-${d.status.toLowerCase()}`}>
                                  {d.status}
                                </span>
                              </td>
                              <td>
                                <Link to={`/donations/${d.id}`} className="btn btn-secondary btn-sm">
                                  Details
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              <div className="card">
                <div className="card-body">
                  <div className="page-header" style={{ marginBottom: 14 }}>
                    <h2 style={{ fontSize: '1.15rem' }}>NGO Requests &amp; Pickup Updates</h2>
                  </div>

                  {requests.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)' }}>
                      No NGO pickup requests yet. Use AI Recommendations to invite nearby verified
                      NGOs!
                    </p>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Food</th>
                            <th>NGO</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {requests.slice(0, 5).map((r) => (
                            <tr key={r.id}>
                              <td>
                                <strong>{r.foodName}</strong>
                              </td>
                              <td>
                                {r.ngoName}
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                  {r.ngoPhone}
                                </div>
                              </td>
                              <td>
                                <span className={`badge badge-${r.status.toLowerCase()}`}>
                                  {r.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
