import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Sparkles, Upload, Save, AlertCircle, CheckCircle2, LocateFixed } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import {
  aiAPI,
  donationsAPI,
  extractErrorMessage,
  getDonationImageUrl,
  getStoredUser,
} from '../services/api';
import { getCurrentBrowserLocation } from '../services/geolocation';

const CATEGORIES = [
  'Cooked Meals',
  'Bakery',
  'Fruits & Vegetables',
  'Packaged Food',
  'Grains & Staples',
  'Dairy',
  'Beverages',
];

export default function AddDonation({ user }) {
  const currentUser = user || getStoredUser();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');

  const [form, setForm] = useState({
    foodName: '',
    category: 'Cooked Meals',
    quantity: '',
    unit: 'meals',
    description: '',
    location: currentUser?.address || '',
    city: currentUser?.city || '',
    latitude: currentUser?.latitude != null ? String(currentUser.latitude) : '',
    longitude: currentUser?.longitude != null ? String(currentUser.longitude) : '',
    expiryDate: '',
    pickupTime: '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(Boolean(editId));
  const [aiLoading, setAiLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [error, setError] = useState('');
  const [aiMessage, setAiMessage] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!editId) return;
    let active = true;
    async function loadDonation() {
      try {
        const res = await donationsAPI.getById(editId);
        if (!active) return;
        const d = res.data;
        setForm({
          foodName: d.foodName || '',
          category: d.category || 'Cooked Meals',
          quantity: d.quantity || '',
          unit: d.unit || 'meals',
          description: d.description || '',
          location: d.location || '',
          city: d.city || '',
          latitude: d.latitude != null ? String(d.latitude) : '',
          longitude: d.longitude != null ? String(d.longitude) : '',
          expiryDate: d.expiryDate ? d.expiryDate.slice(0, 16) : '',
          pickupTime: d.pickupTime || '',
        });
        if (d.imageUrl) {
          setImagePreview(getDonationImageUrl(d.imageUrl));
        }
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Unable to load donation for editing.'));
      } finally {
        if (active) setPageLoading(false);
      }
    }
    loadDonation();
    return () => {
      active = false;
    };
  }, [editId]);

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleCaptureGps = async () => {
    setError('');
    setAiMessage('');
    setGpsLoading(true);
    try {
      const coords = await getCurrentBrowserLocation();
      setForm((prev) => ({
        ...prev,
        latitude: String(coords.latitude),
        longitude: String(coords.longitude),
      }));
      setAiMessage(`GPS coordinates captured (${coords.latitude}, ${coords.longitude}).`);
    } catch (err) {
      setError(err.message);
    } finally {
      setGpsLoading(false);
    }
  };

  const handleGenerateAiDescription = async () => {
    setAiMessage('');
    setError('');
    if (!form.foodName.trim() || !form.category.trim()) {
      setError('Please enter Food Name and Category first to generate an AI description.');
      return;
    }

    setAiLoading(true);
    try {
      const res = await aiAPI.generateDescription({
        foodName: form.foodName.trim(),
        category: form.category,
        quantity: form.quantity ? Number(form.quantity) : null,
        unit: form.unit,
      });
      if (res.data?.description) {
        updateField('description', res.data.description);
        setAiMessage(
          res.data?.mode === 'GEMINI'
            ? 'AI food description generated using Google Gemini.'
            : 'AI food description generated using FoodBridge Smart Engine.'
        );
      } else {
        setError('Gemini AI did not return a description.');
      }
    } catch (err) {
      setError(
        extractErrorMessage(
          err,
          'Gemini AI is not configured or unavailable. Check GEMINI_API_KEY on the backend.'
        )
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.quantity || Number(form.quantity) <= 0) {
      setError('Quantity must be greater than zero.');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('foodName', form.foodName.trim());
      formData.append('category', form.category);
      formData.append('quantity', String(form.quantity));
      formData.append('unit', form.unit.trim() || 'meals');
      formData.append('description', form.description.trim());
      formData.append('location', form.location.trim());
      formData.append('city', form.city.trim());
      if (form.latitude && form.longitude) {
        formData.append('latitude', form.latitude);
        formData.append('longitude', form.longitude);
      }
      formData.append('expiryDate', form.expiryDate);
      formData.append('pickupTime', form.pickupTime.trim());
      if (imageFile) {
        formData.append('image', imageFile);
      }

      if (editId) {
        await donationsAPI.update(editId, formData);
        setSuccess('Food donation updated successfully!');
      } else {
        await donationsAPI.create(formData);
        setSuccess('Food donation published successfully!');
      }

      setTimeout(() => navigate('/my-donations'), 900);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save donation.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar user={currentUser} />
      <div className="dashboard-main">
        <div className="page-header">
          <div>
            <h1 className="page-title">{editId ? 'Edit Food Donation' : 'Add Food Donation'}</h1>
            <p className="page-subtitle">
              Provide accurate food details so nearby NGOs can coordinate safe pickup on time.
            </p>
          </div>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}
        {aiMessage && (
          <div className="alert alert-info">
            <Sparkles size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{aiMessage}</span>
          </div>
        )}
        {success && (
          <div className="alert alert-success">
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{success}</span>
          </div>
        )}

        {pageLoading ? (
          <div className="spinner-wrap">
            <div className="spinner" />
            <span>Loading donation details...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="form-card">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Food Name *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g., Fresh Vegetable Biryani"
                  value={form.foodName}
                  onChange={(e) => updateField('foodName', e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="form-control"
                  value={form.category}
                  onChange={(e) => updateField('category', e.target.value)}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Quantity *</label>
                <input
                  type="number"
                  min={1}
                  className="form-control"
                  placeholder="e.g., 50"
                  value={form.quantity}
                  onChange={(e) => updateField('quantity', e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Unit</label>
                <select
                  className="form-control"
                  value={form.unit}
                  onChange={(e) => updateField('unit', e.target.value)}
                >
                  <option value="meals">meals</option>
                  <option value="kg">kg</option>
                  <option value="packs">packs</option>
                  <option value="trays">trays</option>
                  <option value="boxes">boxes</option>
                </select>
              </div>

              <div className="form-group full">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <label className="form-label">Description *</label>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleGenerateAiDescription}
                    disabled={aiLoading}
                  >
                    <Sparkles size={15} />
                    {aiLoading ? 'Generating with Gemini...' : 'Generate with AI'}
                  </button>
                </div>
                <textarea
                  className="form-control"
                  placeholder="Describe freshness, packaging, allergen notes, and storage condition..."
                  value={form.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Pickup Address / Location *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Street address & landmark"
                  value={form.location}
                  onChange={(e) => updateField('location', e.target.value)}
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
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <label className="form-label">GPS Coordinates (For Nearby NGO Matching &amp; Google Maps)</label>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleCaptureGps}
                    disabled={gpsLoading}
                  >
                    <LocateFixed size={15} />
                    {gpsLoading ? 'Getting GPS...' : 'Capture Current GPS Location'}
                  </button>
                </div>
                <div className="form-grid">
                  <input
                    type="number"
                    step="any"
                    className="form-control"
                    placeholder="Latitude (captured via GPS)"
                    value={form.latitude}
                    onChange={(e) => updateField('latitude', e.target.value)}
                  />
                  <input
                    type="number"
                    step="any"
                    className="form-control"
                    placeholder="Longitude (captured via GPS)"
                    value={form.longitude}
                    onChange={(e) => updateField('longitude', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Best Before / Expiry Date &amp; Time *</label>
                <input
                  type="datetime-local"
                  className="form-control"
                  value={form.expiryDate}
                  onChange={(e) => updateField('expiryDate', e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Preferred Pickup Window *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g., Today, 7:00 PM - 9:30 PM"
                  value={form.pickupTime}
                  onChange={(e) => updateField('pickupTime', e.target.value)}
                  required
                />
              </div>

              <div className="form-group full">
                <label className="form-label">Food Photo (Optional - JPG, PNG, WEBP)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                  <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={16} />
                    Choose Food Image
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      style={{ display: 'none' }}
                    />
                  </label>
                  {imageFile && (
                    <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                      {imageFile.name}
                    </span>
                  )}
                </div>
                {imagePreview && (
                  <img
                    src={imagePreview}
                    alt="Food preview"
                    style={{
                      marginTop: 12,
                      maxHeight: 200,
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                    }}
                  />
                )}
              </div>

              <div className="form-group full" style={{ marginTop: 8 }}>
                <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
                  <Save size={18} />
                  {loading
                    ? 'Saving Donation...'
                    : editId
                    ? 'Update Donation'
                    : 'Publish Food Donation'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
