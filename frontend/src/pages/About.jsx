import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf, Sparkles, ShieldCheck, UtensilsCrossed, Building2, CheckCircle2 } from 'lucide-react';

export default function About() {
  return (
    <div className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-tag">About FoodBridge</span>
          <h1 className="section-title">Reducing Food Waste Through Smart Community Collaboration</h1>
          <p className="section-desc">
            FoodBridge connects surplus edible food from restaurants, hotels, hostels, and
            individuals directly with verified NGOs and shelters using real-time coordination and
            Google Gemini AI.
          </p>
        </div>

        <div className="grid-3" style={{ marginBottom: 42 }}>
          <div className="card">
            <div className="card-body">
              <div className="stat-icon" style={{ marginBottom: 14 }}>
                <UtensilsCrossed size={22} />
              </div>
              <h3 style={{ marginBottom: 8 }}>For Food Donors</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem' }}>
                List surplus meals in under a minute, upload food photos, generate clear descriptions
                with AI, and track donations from listing to verified delivery.
              </p>
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <div className="stat-icon" style={{ marginBottom: 14 }}>
                <Building2 size={22} />
              </div>
              <h3 style={{ marginBottom: 8 }}>For Verified NGOs</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem' }}>
                Discover nearby available food by city and category, review AI urgency priorities,
                accept requests, and update pickup and delivery milestones.
              </p>
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <div className="stat-icon" style={{ marginBottom: 14 }}>
                <ShieldCheck size={22} />
              </div>
              <h3 style={{ marginBottom: 8 }}>Admin Oversight</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem' }}>
                Verify NGO registrations, monitor live donation volume, manage platform users, and
                review category and completion reports.
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body" style={{ padding: 32 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <Sparkles size={22} color="var(--primary)" />
              <h2 style={{ fontSize: '1.4rem' }}>Google Gemini AI Capabilities</h2>
            </div>
            <div className="grid-3" style={{ marginTop: 18 }}>
              <div style={{ display: 'flex', gap: 10 }}>
                <CheckCircle2 size={20} color="var(--primary)" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>AI NGO Matching</strong>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    Evaluates location, food category, quantity, and NGO daily capacity to rank the
                    best NGO partners with clear explanations.
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <CheckCircle2 size={20} color="var(--primary)" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>AI Description Generator</strong>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    Helps donors craft accurate, hygienic, NGO-ready food descriptions from just a
                    food name and category.
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <CheckCircle2 size={20} color="var(--primary)" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>AI Donation Priority</strong>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    Scores perishability and expiry urgency so high-priority meals get picked up
                    first.
                  </p>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 26, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/register" className="btn btn-primary">
                <Leaf size={17} /> Get Started Today
              </Link>
              <Link to="/available-donations" className="btn btn-secondary">
                Explore Available Donations
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
