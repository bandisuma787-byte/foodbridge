import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Building2,
  FileText,
  Gauge,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Send,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import {
  aiAPI,
  donationsAPI,
  extractErrorMessage,
  getStoredUser,
  requestsAPI,
} from '../services/api';

const CATEGORIES = [
  'Cooked Meals',
  'Bakery',
  'Fruits & Vegetables',
  'Packaged Food',
  'Grains & Staples',
  'Dairy',
  'Beverages',
];

export default function AIRecommendations({ user }) {
  const currentUser = user || getStoredUser();
  const [searchParams] = useSearchParams();
  const initialDonationId = searchParams.get('donationId') || '';

  const [aiStatus, setAiStatus] = useState({ configured: true, message: '' });
  const [donations, setDonations] = useState([]);
  const [activeTab, setActiveTab] = useState('MATCH');

  // Match NGOs state
  const [selectedDonationId, setSelectedDonationId] = useState(initialDonationId);
  const [matchForm, setMatchForm] = useState({
    foodName: '',
    category: 'Cooked Meals',
    quantity: 60,
    unit: 'meals',
    location: '',
    city: 'Bengaluru',
  });
  const [matchResult, setMatchResult] = useState(null);

  // Description Generator state
  const [descForm, setDescForm] = useState({
    foodName: '',
    category: 'Cooked Meals',
    quantity: 50,
    unit: 'meals',
    additionalNotes: '',
  });
  const [descResult, setDescResult] = useState('');

  // Priority state
  const [priorityDonationId, setPriorityDonationId] = useState(initialDonationId);
  const [priorityForm, setPriorityForm] = useState({
    foodName: '',
    category: 'Cooked Meals',
    quantity: 50,
    unit: 'meals',
    expiryDate: '',
    status: 'AVAILABLE',
  });
  const [priorityResult, setPriorityResult] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [statusRes, donRes] = await Promise.all([
          aiAPI.getStatus(),
          currentUser?.role === 'DONOR' ? donationsAPI.getMy() : donationsAPI.getAll(),
        ]);
        if (!active) return;
        setAiStatus(statusRes.data);
        setDonations(donRes.data || []);
        if (!initialDonationId && donRes.data?.length > 0) {
          setSelectedDonationId(String(donRes.data[0].id));
          setPriorityDonationId(String(donRes.data[0].id));
        }
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Failed to initialize AI workspace.'));
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleMatchNgos = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setMatchResult(null);
    setLoading(true);
    try {
      const payload = selectedDonationId
        ? { donationId: Number(selectedDonationId) }
        : { ...matchForm, quantity: Number(matchForm.quantity) };
      const res = await aiAPI.matchNgos(payload);
      setMatchResult(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'AI NGO matching failed.'));
    } finally {
      setLoading(false);
    }
  };

  const handleAssignNgo = async (ngoId) => {
    if (!selectedDonationId) {
      setError('Select an existing donation to send a direct pickup request to this NGO.');
      return;
    }
    setError('');
    setSuccess('');
    try {
      await requestsAPI.create({
        donationId: Number(selectedDonationId),
        ngoId,
        notes: 'Matched via FoodBridge Gemini AI recommendation.',
      });
      setSuccess('Pickup request sent to the recommended NGO!');
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not send request to NGO.'));
    }
  };

  const handleGenerateDescription = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setDescResult('');
    setLoading(true);
    try {
      const res = await aiAPI.generateDescription({
        ...descForm,
        quantity: descForm.quantity ? Number(descForm.quantity) : null,
      });
      setDescResult(res.data?.description || '');
    } catch (err) {
      setError(extractErrorMessage(err, 'AI description generation failed.'));
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzePriority = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setPriorityResult(null);
    setLoading(true);
    try {
      const payload = priorityDonationId
        ? { donationId: Number(priorityDonationId) }
        : { ...priorityForm, quantity: Number(priorityForm.quantity) };
      const res = await aiAPI.analyzePriority(payload);
      setPriorityResult(res.data);
      if (priorityDonationId) {
        setSuccess('Priority analyzed and saved to the donation record.');
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'AI priority analysis failed.'));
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
            <h1 className="page-title">AI Recommendations &amp; Smart Logistics</h1>
            <p className="page-subtitle">
              Powered by Google Gemini API through the Spring Boot backend.
            </p>
          </div>
        </div>

        {aiStatus.message && (
          <div className="alert alert-info">
            <Sparkles size={20} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>
                {aiStatus.geminiConfigured
                  ? 'Google Gemini AI Active'
                  : 'FoodBridge Smart Logistics AI Engine Active'}
              </strong>
              <div style={{ fontSize: '0.88rem', marginTop: 3 }}>{aiStatus.message}</div>
            </div>
          </div>
        )}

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

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 22 }}>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'MATCH' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('MATCH')}
          >
            <Building2 size={15} /> AI NGO Matching
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'DESC' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('DESC')}
          >
            <FileText size={15} /> AI Food Description
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'PRIORITY' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('PRIORITY')}
          >
            <Gauge size={15} /> AI Donation Priority
          </button>
        </div>

        {/* TAB 1: AI NGO MATCHING */}
        {activeTab === 'MATCH' && (
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <form onSubmit={handleMatchNgos} className="form-card">
              <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>Match Donation to Best NGOs</h2>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Select Existing Donation (Recommended)</label>
                <select
                  className="form-control"
                  value={selectedDonationId}
                  onChange={(e) => setSelectedDonationId(e.target.value)}
                >
                  <option value="">-- Or enter custom donation details below --</option>
                  {donations.map((d) => (
                    <option key={d.id} value={d.id}>
                      #{d.id} - {d.foodName} ({d.quantity} {d.unit}, {d.city}) [{d.status}]
                    </option>
                  ))}
                </select>
              </div>

              {!selectedDonationId && (
                <div className="form-grid" style={{ marginBottom: 16 }}>
                  <div className="form-group">
                    <label className="form-label">Food Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={matchForm.foodName}
                      onChange={(e) =>
                        setMatchForm((p) => ({ ...p, foodName: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <select
                      className="form-control"
                      value={matchForm.category}
                      onChange={(e) =>
                        setMatchForm((p) => ({ ...p, category: e.target.value }))
                      }
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Quantity</label>
                    <input
                      type="number"
                      className="form-control"
                      value={matchForm.quantity}
                      onChange={(e) =>
                        setMatchForm((p) => ({ ...p, quantity: e.target.value }))
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input
                      type="text"
                      className="form-control"
                      value={matchForm.city}
                      onChange={(e) => setMatchForm((p) => ({ ...p, city: e.target.value }))}
                    />
                  </div>
                </div>
              )}

              <button type="submit" className="btn btn-primary" disabled={loading}>
                <Sparkles size={16} />
                {loading ? 'Analyzing NGOs with Gemini...' : 'Find Best Matching NGOs'}
              </button>
            </form>

            <div className="card">
              <div className="card-body">
                <h2 style={{ fontSize: '1.2rem', marginBottom: 12 }}>AI NGO Recommendations</h2>
                {!matchResult ? (
                  <p style={{ color: 'var(--text-muted)' }}>
                    Run the matcher to see ranked NGO recommendations with match scores and
                    reasoning.
                  </p>
                ) : (
                  <div>
                    {matchResult.summary && (
                      <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>
                        {matchResult.summary}
                      </p>
                    )}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      {(matchResult.recommendations || []).map((rec, idx) => (
                        <div
                          key={rec.ngoId || idx}
                          style={{
                            padding: 16,
                            border: '1px solid var(--border)',
                            borderRadius: 12,
                            background: 'var(--bg)',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 10,
                              marginBottom: 6,
                            }}
                          >
                            <strong>
                              #{idx + 1} {rec.organizationName}
                            </strong>
                            <span className="badge badge-available">
                              Match Score: {rec.matchScore}%
                            </span>
                          </div>
                          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                            {rec.reason}
                          </p>
                          {(currentUser?.role === 'DONOR' || currentUser?.role === 'ADMIN') &&
                            selectedDonationId &&
                            rec.ngoId && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                style={{ marginTop: 10 }}
                                onClick={() => handleAssignNgo(rec.ngoId)}
                              >
                                <Send size={13} /> Send Pickup Request to NGO
                              </button>
                            )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: AI FOOD DESCRIPTION GENERATOR */}
        {activeTab === 'DESC' && (
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <form onSubmit={handleGenerateDescription} className="form-card">
              <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>
                AI Food Description Generator
              </h2>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Food Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g., Paneer Pulao & Dal Fry"
                    value={descForm.foodName}
                    onChange={(e) => setDescForm((p) => ({ ...p, foodName: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-control"
                    value={descForm.category}
                    onChange={(e) => setDescForm((p) => ({ ...p, category: e.target.value }))}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Quantity</label>
                  <input
                    type="number"
                    className="form-control"
                    value={descForm.quantity}
                    onChange={(e) => setDescForm((p) => ({ ...p, quantity: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Unit</label>
                  <input
                    type="text"
                    className="form-control"
                    value={descForm.unit}
                    onChange={(e) => setDescForm((p) => ({ ...p, unit: e.target.value }))}
                  />
                </div>
                <div className="form-group full">
                  <label className="form-label">Additional Notes (Optional)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g., Packed in sealed foil containers, vegetarian"
                    value={descForm.additionalNotes}
                    onChange={(e) =>
                      setDescForm((p) => ({ ...p, additionalNotes: e.target.value }))
                    }
                  />
                </div>
                <div className="form-group full">
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    <Sparkles size={16} />
                    {loading ? 'Generating...' : 'Generate Description'}
                  </button>
                </div>
              </div>
            </form>

            <div className="card">
              <div className="card-body">
                <h2 style={{ fontSize: '1.2rem', marginBottom: 12 }}>Generated Description</h2>
                {descResult ? (
                  <div
                    style={{
                      padding: 18,
                      background: 'var(--accent-soft)',
                      borderRadius: 12,
                      border: '1px solid #b9dfc0',
                    }}
                  >
                    <p style={{ fontSize: '0.96rem', color: 'var(--text)' }}>{descResult}</p>
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-muted)' }}>
                    Enter a food name and category to generate a clear, NGO-ready food donation
                    description.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: AI DONATION PRIORITY */}
        {activeTab === 'PRIORITY' && (
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <form onSubmit={handleAnalyzePriority} className="form-card">
              <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>
                AI Donation Priority Analyzer
              </h2>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Select Existing Donation</label>
                <select
                  className="form-control"
                  value={priorityDonationId}
                  onChange={(e) => setPriorityDonationId(e.target.value)}
                >
                  <option value="">-- Or analyze custom expiry details --</option>
                  {donations.map((d) => (
                    <option key={d.id} value={d.id}>
                      #{d.id} - {d.foodName} (Expires:{' '}
                      {new Date(d.expiryDate).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              {!priorityDonationId && (
                <div className="form-grid" style={{ marginBottom: 16 }}>
                  <div className="form-group">
                    <label className="form-label">Food Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={priorityForm.foodName}
                      onChange={(e) =>
                        setPriorityForm((p) => ({ ...p, foodName: e.target.value }))
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select
                      className="form-control"
                      value={priorityForm.category}
                      onChange={(e) =>
                        setPriorityForm((p) => ({ ...p, category: e.target.value }))
                      }
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Quantity</label>
                    <input
                      type="number"
                      className="form-control"
                      value={priorityForm.quantity}
                      onChange={(e) =>
                        setPriorityForm((p) => ({ ...p, quantity: e.target.value }))
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expiry Date &amp; Time *</label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      value={priorityForm.expiryDate}
                      onChange={(e) =>
                        setPriorityForm((p) => ({ ...p, expiryDate: e.target.value }))
                      }
                      required
                    />
                  </div>
                </div>
              )}

              <button type="submit" className="btn btn-primary" disabled={loading}>
                <Gauge size={16} />
                {loading ? 'Evaluating Priority...' : 'Analyze Donation Priority'}
              </button>
            </form>

            <div className="card">
              <div className="card-body">
                <h2 style={{ fontSize: '1.2rem', marginBottom: 12 }}>Priority Assessment</h2>
                {!priorityResult ? (
                  <p style={{ color: 'var(--text-muted)' }}>
                    Analyze food expiry, quantity, and availability to recommend pickup priority.
                  </p>
                ) : (
                  <div
                    style={{
                      padding: 18,
                      background: 'var(--bg)',
                      borderRadius: 12,
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
                      <span
                        className={`badge badge-${(
                          priorityResult.priority || 'medium'
                        ).toLowerCase()}`}
                      >
                        Priority: {priorityResult.priority}
                      </span>
                      {priorityResult.urgencyScore && (
                        <span className="badge badge-neutral">
                          Urgency Score: {priorityResult.urgencyScore}/100
                        </span>
                      )}
                    </div>
                    <p style={{ fontSize: '0.94rem', marginBottom: 8 }}>{priorityResult.reason}</p>
                    {priorityResult.recommendedAction && (
                      <p style={{ fontSize: '0.88rem', color: 'var(--primary)', fontWeight: 600 }}>
                        Recommended Action: {priorityResult.recommendedAction}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
