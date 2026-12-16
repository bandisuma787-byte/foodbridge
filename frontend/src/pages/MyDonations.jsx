import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  Edit,
  Trash2,
  XCircle,
  Eye,
  Sparkles,
  MapPin,
  Clock,
  Package,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import {
  donationsAPI,
  extractErrorMessage,
  getDonationImageUrl,
  getStoredUser,
} from '../services/api';
import { useLiveRefresh } from '../services/realtime';
import { formatTimeRemaining } from '../utils/timeUtils';

export default function MyDonations({ user }) {
  const currentUser = user || getStoredUser();
  const [donations, setDonations] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadDonations = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await donationsAPI.getMy();
      setDonations(res.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load your donations.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDonations();
  }, []);

  useLiveRefresh(loadDonations);

  const handleCancel = async (id) => {
    setError('');
    setFeedback('');
    try {
      await donationsAPI.update(id, { status: 'CANCELLED' });
      setFeedback('Donation marked as cancelled.');
      loadDonations();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not cancel donation.'));
    }
  };

  const handleDelete = async (id) => {
    setError('');
    setFeedback('');
    try {
      await donationsAPI.remove(id);
      setFeedback('Donation deleted successfully.');
      setDonations((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not delete donation.'));
    }
  };

  const filtered = donations.filter((d) =>
    statusFilter === 'ALL' ? true : d.status === statusFilter
  );

  return (
    <div className="dashboard-layout">
      <Sidebar user={currentUser} />
      <div className="dashboard-main">
        <div className="page-header">
          <div>
            <h1 className="page-title">My Food Donations</h1>
            <p className="page-subtitle">
              Track status, edit eligible donations, or find AI-matched NGOs.
            </p>
          </div>
          <Link to="/add-donation" className="btn btn-primary">
            <PlusCircle size={17} /> Add Donation
          </Link>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}
        {feedback && (
          <div className="alert alert-success">
            <CheckCircle2 size={18} />
            <span>{feedback}</span>
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22 }}>
          {['ALL', 'AVAILABLE', 'REQUESTED', 'ACCEPTED', 'PICKED_UP', 'DELIVERED', 'CANCELLED'].map(
            (st) => (
              <button
                key={st}
                type="button"
                className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            )
          )}
        </div>

        {loading ? (
          <div className="spinner-wrap">
            <div className="spinner" />
            <span>Loading your donations...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="card">
            <div className="card-body" style={{ textAlign: 'center', padding: 40 }}>
              <h3 style={{ marginBottom: 8 }}>No Donations Found</h3>
              <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>
                Post a surplus meal listing to connect with verified NGOs in your city.
              </p>
              <Link to="/add-donation" className="btn btn-primary">
                Add Food Donation
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid-3">
            {filtered.map((d) => {
              const canModify = d.status === 'AVAILABLE' || d.status === 'REQUESTED';
              const canDelete = !['PICKED_UP', 'DELIVERED'].includes(d.status);
              return (
                <div key={d.id} className="donation-card">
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
                    <div className="donation-meta">
                      <div className="meta-row">
                        <Package size={15} />
                        <span>
                          {d.quantity} {d.unit}
                        </span>
                      </div>
                      <div className="meta-row">
                        <MapPin size={15} />
                        <span>{d.location}</span>
                      </div>
                      <div className="meta-row">
                        <Clock size={15} />
                        <span>Pickup: {d.pickupTime}</span>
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
                        <Eye size={14} /> View
                      </Link>
                      {canModify && (
                        <Link to={`/add-donation?edit=${d.id}`} className="btn btn-secondary btn-sm">
                          <Edit size={14} /> Edit
                        </Link>
                      )}
                      {canModify && (
                        <Link
                          to={`/ai-recommendations?donationId=${d.id}`}
                          className="btn btn-primary btn-sm"
                        >
                          <Sparkles size={14} /> AI Match
                        </Link>
                      )}
                      {canModify && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleCancel(d.id)}
                        >
                          <XCircle size={14} /> Cancel
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(d.id)}
                        >
                          <Trash2 size={14} /> Delete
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
