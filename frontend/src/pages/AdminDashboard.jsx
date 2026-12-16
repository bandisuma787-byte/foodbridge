import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Building2,
  Package,
  Clock,
  CheckCircle2,
  ShieldCheck,
  ShieldX,
  BarChart3,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import {
  adminAPI,
  donationsAPI,
  extractErrorMessage,
  getStoredUser,
} from '../services/api';
import { useLiveRefresh } from '../services/realtime';

export default function AdminDashboard({ user }) {
  const currentUser = user || getStoredUser();
  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);
  const [ngos, setNgos] = useState([]);
  const [donations, setDonations] = useState([]);
  const [activeTab, setActiveTab] = useState('REPORTS');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, usersRes, ngosRes, donRes] = await Promise.all([
        adminAPI.getDashboard(),
        adminAPI.getUsers(),
        adminAPI.getNgos(),
        donationsAPI.getAll(),
      ]);
      setDashboard(dashRes.data);
      setUsers(usersRes.data || []);
      setNgos(ngosRes.data || []);
      setDonations(donRes.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin dashboard data.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useLiveRefresh(loadAll);

  const handleVerifyNgo = async (ngoId, verified) => {
    setError('');
    setSuccess('');
    try {
      await adminAPI.verifyNgo(ngoId, {
        verified,
        verificationNotes: verified
          ? 'Verified by FoodBridge Admin'
          : 'Verification revoked by Admin',
      });
      setSuccess(verified ? 'NGO account verified successfully.' : 'NGO verification revoked.');
      loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update NGO verification.'));
    }
  };

  const handleToggleUser = async (userId, enabled) => {
    setError('');
    setSuccess('');
    try {
      await adminAPI.updateUserStatus(userId, enabled);
      setSuccess(`User account ${enabled ? 'enabled' : 'disabled'}.`);
      loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update user status.'));
    }
  };

  const handleDeleteDonation = async (id) => {
    setError('');
    setSuccess('');
    try {
      await donationsAPI.remove(id);
      setSuccess('Donation removed successfully.');
      loadAll();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete donation.'));
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar user={currentUser} />
      <div className="dashboard-main">
        <div className="page-header">
          <div>
            <h1 className="page-title">Admin Control Center</h1>
            <p className="page-subtitle">
              Monitor platform donations, verify NGO registrations, manage users, and inspect
              reports.
            </p>
          </div>
        </div>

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

        {loading || !dashboard ? (
          <div className="spinner-wrap">
            <div className="spinner" />
            <span>Loading admin analytics...</span>
          </div>
        ) : (
          <>
            {/* 5 Core Admin Metrics */}
            <div className="grid-4" style={{ marginBottom: 24 }}>
              <div className="stat-card">
                <div className="stat-icon">
                  <Users size={22} />
                </div>
                <div>
                  <div className="stat-value">{dashboard.totalDonors}</div>
                  <div className="stat-label">Total Donors</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">
                  <Building2 size={22} />
                </div>
                <div>
                  <div className="stat-value">{dashboard.totalNgos}</div>
                  <div className="stat-label">
                    Total NGOs ({dashboard.verifiedNgos} Verified)
                  </div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">
                  <Package size={22} />
                </div>
                <div>
                  <div className="stat-value">{dashboard.totalDonations}</div>
                  <div className="stat-label">Total Donations</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">
                  <Clock size={22} />
                </div>
                <div>
                  <div className="stat-value">{dashboard.pendingDonations}</div>
                  <div className="stat-label">
                    Pending ({dashboard.completedDonations} Completed)
                  </div>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
              {[
                { key: 'REPORTS', label: 'Donation Reports & Overview' },
                {
                  key: 'NGOS',
                  label: `Verify NGOs (${dashboard.pendingNgoVerifications} Pending)`,
                },
                { key: 'USERS', label: `Manage Users (${users.length})` },
                { key: 'DONATIONS', label: `Manage Food Donations (${donations.length})` },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  className={`btn btn-sm ${activeTab === t.key ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setActiveTab(t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* TAB 1: REPORTS */}
            {activeTab === 'REPORTS' && (
              <div className="grid-2">
                <div className="card">
                  <div className="card-body">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                      <BarChart3 size={20} color="var(--primary)" />
                      <h2 style={{ fontSize: '1.15rem' }}>Donations by Food Category</h2>
                    </div>
                    {Object.entries(dashboard.categoryDistribution || {}).map(([cat, count]) => {
                      const pct = dashboard.totalDonations
                        ? Math.round((count / dashboard.totalDonations) * 100)
                        : 0;
                      return (
                        <div key={cat} style={{ marginBottom: 14 }}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: '0.88rem',
                              marginBottom: 4,
                            }}
                          >
                            <strong>{cat}</strong>
                            <span>
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div
                            style={{
                              height: 10,
                              background: '#e8eee9',
                              borderRadius: 999,
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${pct}%`,
                                height: '100%',
                                background: 'var(--primary)',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="card">
                  <div className="card-body">
                    <h2 style={{ fontSize: '1.15rem', marginBottom: 16 }}>
                      Donation Status &amp; Impact Summary
                    </h2>
                    <div className="grid-2" style={{ gap: 12, marginBottom: 18 }}>
                      <div className="hero-metric-box" style={{ background: 'var(--bg)' }}>
                        <div className="stat-value" style={{ color: 'var(--primary)' }}>
                          {dashboard.completedDonations}
                        </div>
                        <div className="stat-label">Completed Deliveries</div>
                      </div>
                      <div className="hero-metric-box" style={{ background: 'var(--bg)' }}>
                        <div className="stat-value" style={{ color: 'var(--primary)' }}>
                          {dashboard.totalQuantityDonated}
                        </div>
                        <div className="stat-label">Total Units Shared</div>
                      </div>
                    </div>
                    {Object.entries(dashboard.statusBreakdown || {}).map(([st, count]) => (
                      <div
                        key={st}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '8px 0',
                          borderBottom: '1px solid var(--border)',
                        }}
                      >
                        <span className={`badge badge-${st.toLowerCase()}`}>{st}</span>
                        <strong>{count}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: VERIFY NGOS */}
            {activeTab === 'NGOS' && (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>NGO Organization</th>
                      <th>Registration No</th>
                      <th>City &amp; Capacity</th>
                      <th>Status</th>
                      <th>Verification Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ngos.map((ngo) => (
                      <tr key={ngo.id}>
                        <td>
                          <strong>{ngo.organizationName}</strong>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            {ngo.email} • {ngo.phone}
                          </div>
                        </td>
                        <td>{ngo.registrationNumber}</td>
                        <td>
                          {ngo.city} ({ngo.capacityPerDay} meals/day)
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              ngo.verified ? 'badge-verified' : 'badge-pending'
                            }`}
                          >
                            {ngo.verified ? 'Verified' : 'Unverified'}
                          </span>
                        </td>
                        <td>
                          {ngo.verified ? (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleVerifyNgo(ngo.id, false)}
                            >
                              <ShieldX size={14} /> Revoke
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleVerifyNgo(ngo.id, true)}
                            >
                              <ShieldCheck size={14} /> Verify NGO
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 3: MANAGE USERS */}
            {activeTab === 'USERS' && (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>User / Organization</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>City</th>
                      <th>Account Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td>
                          <strong>{u.organizationName || u.fullName}</strong>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            {u.fullName}
                          </div>
                        </td>
                        <td>{u.email}</td>
                        <td>
                          <span className="badge badge-neutral">{u.role}</span>
                        </td>
                        <td>{u.city}</td>
                        <td>
                          <span
                            className={`badge ${
                              u.enabled ? 'badge-available' : 'badge-cancelled'
                            }`}
                          >
                            {u.enabled ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td>
                          {u.role !== 'ADMIN' && (
                            <button
                              type="button"
                              className={`btn btn-sm ${
                                u.enabled ? 'btn-danger' : 'btn-primary'
                              }`}
                              onClick={() => handleToggleUser(u.id, !u.enabled)}
                            >
                              {u.enabled ? 'Disable' : 'Enable'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 4: MANAGE DONATIONS */}
            {activeTab === 'DONATIONS' && (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Food Name</th>
                      <th>Donor</th>
                      <th>Qty</th>
                      <th>City</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {donations.map((d) => (
                      <tr key={d.id}>
                        <td>
                          <Link
                            to={`/donations/${d.id}`}
                            style={{ fontWeight: 700, color: 'var(--primary)' }}
                          >
                            {d.foodName}
                          </Link>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {d.category}
                          </div>
                        </td>
                        <td>{d.donorOrganization}</td>
                        <td>
                          {d.quantity} {d.unit}
                        </td>
                        <td>{d.city}</td>
                        <td>
                          <span className={`badge badge-${d.status.toLowerCase()}`}>
                            {d.status}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <Link to={`/donations/${d.id}`} className="btn btn-secondary btn-sm">
                              View
                            </Link>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteDonation(d.id)}
                            >
                              <Trash2 size={14} /> Remove
                            </button>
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
      </div>
    </div>
  );
}
