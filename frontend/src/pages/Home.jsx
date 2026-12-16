import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  MapPin,
  Clock,
  Package,
  ShieldCheck,
  UtensilsCrossed,
  Building2,
  Leaf,
} from 'lucide-react';
import { donationsAPI, getDonationImageUrl, getStoredUser, liveAPI, ngosAPI } from '../services/api';
import { useLiveRefresh } from '../services/realtime';
import { formatTimeRemaining } from '../utils/timeUtils';

export default function Home({ user }) {
  const [donations, setDonations] = useState([]);
  const [ngoCount, setNgoCount] = useState(0);
  const [liveStats, setLiveStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const currentUser = user || getStoredUser();

  const loadSummary = useCallback(async () => {
    try {
      const [donRes, ngoRes, statsRes] = await Promise.allSettled([
        donationsAPI.getAll({ status: 'AVAILABLE' }),
        ngosAPI.getAll(false),
        liveAPI.getStats(),
      ]);
      if (donRes.status === 'fulfilled') {
        setDonations(Array.isArray(donRes.value.data) ? donRes.value.data.slice(0, 3) : []);
      }
      if (ngoRes.status === 'fulfilled') {
        setNgoCount(Array.isArray(ngoRes.value.data) ? ngoRes.value.data.length : 0);
      }
      if (statsRes.status === 'fulfilled') {
        setLiveStats(statsRes.value.data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useLiveRefresh(loadSummary);

  const donateTarget =
    currentUser?.role === 'DONOR'
      ? '/add-donation'
      : currentUser
      ? '/available-donations'
      : '/register';

  const getStartedTarget = currentUser
    ? currentUser.role === 'DONOR'
      ? '/donor-dashboard'
      : currentUser.role === 'NGO'
      ? '/ngo-dashboard'
      : '/admin-dashboard'
    : '/register';

  return (
    <div>
      {/* Hero */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <div className="hero-badge">
              <Sparkles size={15} />
              <span>AI-Powered Food Rescue &amp; Donation Network</span>
            </div>
            <h1 className="hero-title">Share Food, Spread Happiness</h1>
            <p className="hero-subtitle">
              Connecting surplus food with people who need it. Together, let&apos;s reduce food waste.
            </p>
            <div className="hero-buttons">
              <Link to={donateTarget} className="btn btn-lg" style={{ background: '#ffffff', color: '#1b5e20' }}>
                <UtensilsCrossed size={18} />
                Donate Food
              </Link>
              <Link to="/available-donations" className="btn btn-lg btn-outline-light">
                <MapPin size={18} />
                Find Food
              </Link>
              <Link to={getStartedTarget} className="btn btn-lg btn-accent">
                Get Started
                <ArrowRight size={18} />
              </Link>
            </div>
          </div>

          <div className="hero-panel">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <Leaf size={22} color="#a5d6a7" />
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Live FoodBridge Network</h3>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.84)' }}>
              Real-time surplus food coordination backed by MySQL and Google Gemini AI matching.
            </p>
            <div className="hero-metrics">
              <div className="hero-metric-box">
                <div className="hero-metric-value">
                  {liveStats ? liveStats.activeDonations : donations.length > 0 ? `${donations.length}+` : 'Active'}
                </div>
                <div className="hero-metric-label">Live Available Listings</div>
              </div>
              <div className="hero-metric-box">
                <div className="hero-metric-value">
                  {liveStats ? liveStats.verifiedNgos : ngoCount > 0 ? ngoCount : 'Verified'}
                </div>
                <div className="hero-metric-label">Verified Partner NGOs</div>
              </div>
              <div className="hero-metric-box">
                <div className="hero-metric-value">
                  {liveStats ? `${liveStats.totalMealsRescued}+` : 'Smart AI'}
                </div>
                <div className="hero-metric-label">Meals Rescued</div>
              </div>
              <div className="hero-metric-box">
                <div className="hero-metric-value">
                  {liveStats ? `${liveStats.co2SavedKg} kg` : 'Real-Time'}
                </div>
                <div className="hero-metric-label">CO₂ Waste Prevented</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">How FoodBridge Works</span>
            <h2 className="section-title">From Surplus to Nourishment in Three Simple Steps</h2>
            <p className="section-desc">
              Designed for restaurants, hotels, hostels, individuals, and verified NGOs to coordinate
              safe food pickups before meals go to waste.
            </p>
          </div>

          <div className="grid-3">
            <div className="card">
              <div className="card-body">
                <div className="stat-icon" style={{ marginBottom: 14 }}>
                  <UtensilsCrossed size={24} />
                </div>
                <h3 style={{ marginBottom: 8 }}>1. Donors List Surplus Food</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem' }}>
                  Post food category, quantity, expiry window, pickup slot, and food photos—with AI
                  assistance for clear descriptions.
                </p>
              </div>
            </div>

            <div className="card">
              <div className="card-body">
                <div className="stat-icon" style={{ marginBottom: 14 }}>
                  <Sparkles size={24} />
                </div>
                <h3 style={{ marginBottom: 8 }}>2. AI Matches &amp; Prioritizes</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem' }}>
                  Google Gemini evaluates expiry urgency and recommends nearby verified NGOs with
                  capacity and matching food preferences.
                </p>
              </div>
            </div>

            <div className="card">
              <div className="card-body">
                <div className="stat-icon" style={{ marginBottom: 14 }}>
                  <ShieldCheck size={24} />
                </div>
                <h3 style={{ marginBottom: 8 }}>3. NGOs Pick Up &amp; Deliver</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem' }}>
                  Verified NGOs claim donations, update pickup status in real time, and mark food as
                  delivered with full audit history.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Available Donations */}
      <section className="section" style={{ paddingTop: 10 }}>
        <div className="container">
          <div className="page-header">
            <div>
              <h2 className="section-title" style={{ marginBottom: 4 }}>Latest Available Food Donations</h2>
              <p className="section-desc">Fresh surplus meals ready for NGO pickup right now.</p>
            </div>
            <Link to="/available-donations" className="btn btn-secondary">
              View All Donations <ArrowRight size={16} />
            </Link>
          </div>

          {loading ? (
            <div className="spinner-wrap">
              <div className="spinner" />
              <span>Loading available food donations...</span>
            </div>
          ) : donations.length === 0 ? (
            <div className="card">
              <div className="card-body" style={{ textAlign: 'center', padding: 40 }}>
                <Building2 size={36} color="var(--primary)" style={{ margin: '0 auto 12px' }} />
                <h3 style={{ marginBottom: 6 }}>No Available Donations Listed Right Now</h3>
                <p style={{ color: 'var(--text-muted)', marginBottom: 18 }}>
                  Start the Spring Boot backend &amp; MySQL database, or register as a donor to post
                  the first surplus food donation.
                </p>
                <Link to="/register" className="btn btn-primary">
                  Get Started
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid-3">
              {donations.map((item) => (
                <div key={item.id} className="donation-card">
                  <div className="donation-img-wrap">
                    <img
                      src={getDonationImageUrl(item.imageUrl)}
                      alt={item.foodName}
                      className="donation-img"
                    />
                    <div className="donation-img-badges">
                      <span className="badge badge-available">{item.status}</span>
                      {item.aiPriority && (
                        <span className={`badge badge-${item.aiPriority.toLowerCase()}`}>
                          AI: {item.aiPriority}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="donation-card-body">
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary)' }}>
                      {item.category}
                    </div>
                    <h3 className="donation-title">{item.foodName}</h3>
                    <div className="donation-meta">
                      <div className="meta-row">
                        <Package size={15} />
                        <span>
                          {item.quantity} {item.unit} • {item.donorOrganization}
                        </span>
                      </div>
                      <div className="meta-row">
                        <MapPin size={15} />
                        <span>{item.city || item.location}</span>
                      </div>
                      <div className="meta-row">
                        <Clock size={15} />
                        <span>Pickup: {item.pickupTime}</span>
                      </div>
                      {formatTimeRemaining(item.expiryDate) && (
                        <div>
                          <span className={`countdown-pill ${formatTimeRemaining(item.expiryDate).urgent ? 'urgent' : ''}`}>
                            ⏱ {formatTimeRemaining(item.expiryDate).text}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="donation-card-footer">
                      <Link to={`/donations/${item.id}`} className="btn btn-primary btn-sm" style={{ width: '100%' }}>
                        View Details
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
