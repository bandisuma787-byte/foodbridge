import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, AlertCircle, Building2, UtensilsCrossed } from 'lucide-react';
import { authAPI, extractErrorMessage, setStoredAuth } from '../services/api';

export default function Register({ onAuthChange }) {
  const [form, setForm] = useState({
    role: 'DONOR',
    fullName: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    city: '',
    organizationName: '',
    donorType: 'RESTAURANT',
    registrationNumber: '',
    capacityPerDay: 150,
    serviceAreas: '',
    preferredCategories: 'Cooked Meals, Bakery, Fruits & Vegetables',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (form.role === 'NGO' && !form.registrationNumber.trim()) {
      setError('NGO Registration Number is required.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        role: form.role,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        organizationName: form.organizationName.trim() || form.fullName.trim(),
      };

      if (form.role === 'DONOR') {
        payload.donorType = form.donorType;
      } else {
        payload.registrationNumber = form.registrationNumber.trim();
        payload.capacityPerDay = Number(form.capacityPerDay) || 100;
        payload.serviceAreas = form.serviceAreas.trim();
        payload.preferredCategories = form.preferredCategories.trim();
      }

      const res = await authAPI.register(payload);
      setStoredAuth(res.data);
      if (onAuthChange) onAuthChange(res.data);
      navigate(res.data.role === 'NGO' ? '/ngo-dashboard' : '/donor-dashboard');
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed. Please check your details.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 680 }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Join FoodBridge</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginTop: 4 }}>
            Create a Donor or NGO account to start reducing food waste
          </p>
        </div>

        {/* Role Selector */}
        <div className="grid-2" style={{ gap: 12, marginBottom: 22 }}>
          <button
            type="button"
            className={`btn ${form.role === 'DONOR' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '14px' }}
            onClick={() => updateField('role', 'DONOR')}
          >
            <UtensilsCrossed size={18} />
            Register as Food Donor
          </button>
          <button
            type="button"
            className={`btn ${form.role === 'NGO' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '14px' }}
            onClick={() => updateField('role', 'NGO')}
          >
            <Building2 size={18} />
            Register as NGO
          </button>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              className="form-control"
              placeholder="Contact person name"
              value={form.fullName}
              onChange={(e) => updateField('fullName', e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              {form.role === 'NGO' ? 'NGO Organization Name *' : 'Organization / Restaurant Name'}
            </label>
            <input
              type="text"
              className="form-control"
              placeholder={form.role === 'NGO' ? 'e.g., Feeding Hands Foundation' : 'e.g., Green Spice Kitchen'}
              value={form.organizationName}
              onChange={(e) => updateField('organizationName', e.target.value)}
              required={form.role === 'NGO'}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address *</label>
            <input
              type="email"
              className="form-control"
              placeholder="name@organization.org"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password (min 6 chars) *</label>
            <input
              type="password"
              className="form-control"
              placeholder="Create a secure password"
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
              required
              minLength={6}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Phone Number *</label>
            <input
              type="text"
              className="form-control"
              placeholder="+91-9876543210"
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">City *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g., Bengaluru"
              value={form.city}
              onChange={(e) => updateField('city', e.target.value)}
              required
            />
          </div>

          <div className="form-group full">
            <label className="form-label">Street Address *</label>
            <input
              type="text"
              className="form-control"
              placeholder="Building, street, area"
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              required
            />
          </div>

          {form.role === 'DONOR' ? (
            <div className="form-group full">
              <label className="form-label">Donor Type</label>
              <select
                className="form-control"
                value={form.donorType}
                onChange={(e) => updateField('donorType', e.target.value)}
              >
                <option value="RESTAURANT">Restaurant</option>
                <option value="HOTEL">Hotel</option>
                <option value="HOSTEL">Hostel / Canteen</option>
                <option value="CATERER">Caterer / Event</option>
                <option value="INDIVIDUAL">Individual</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
          ) : (
            <>
              <div className="form-group">
                <label className="form-label">NGO Registration Number *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g., NGO-BLR-2026-009"
                  value={form.registrationNumber}
                  onChange={(e) => updateField('registrationNumber', e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Daily Meal Capacity</label>
                <input
                  type="number"
                  min={1}
                  className="form-control"
                  value={form.capacityPerDay}
                  onChange={(e) => updateField('capacityPerDay', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Service Areas</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g., Indiranagar, Koramangala"
                  value={form.serviceAreas}
                  onChange={(e) => updateField('serviceAreas', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Preferred Food Categories</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Cooked Meals, Bakery, Fruits"
                  value={form.preferredCategories}
                  onChange={(e) => updateField('preferredCategories', e.target.value)}
                />
              </div>
            </>
          )}

          <div className="form-group full" style={{ marginTop: 6 }}>
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              <UserPlus size={18} />
              {loading ? 'Creating Account...' : `Create ${form.role} Account`}
            </button>
          </div>
        </form>

        <p style={{ textAlign: 'center', marginTop: 18, fontSize: '0.92rem', color: 'var(--text-muted)' }}>
          Already registered?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
