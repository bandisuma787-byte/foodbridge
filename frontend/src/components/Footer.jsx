import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf, HeartHandshake } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <span className="brand-icon" style={{ width: 34, height: 34 }}>
                <Leaf size={18} />
              </span>
              <strong style={{ fontSize: '1.2rem', color: '#ffffff' }}>FoodBridge</strong>
            </div>
            <p style={{ fontSize: '0.92rem', color: 'rgba(255,255,255,0.78)', maxWidth: 360 }}>
              An AI-powered food rescue platform bridging restaurants, hotels, hostels, and
              individuals with verified NGOs to eliminate food waste and fight hunger.
            </p>
          </div>

          <div>
            <h4 style={{ color: '#ffffff', marginBottom: 12, fontSize: '0.98rem' }}>Platform</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.9rem' }}>
              <Link to="/available-donations">Browse Available Food</Link>
              <Link to="/register">Register as Donor or NGO</Link>
              <Link to="/ai-recommendations">AI NGO Matching & Priority</Link>
              <Link to="/about">How FoodBridge Works</Link>
            </div>
          </div>

          <div>
            <h4 style={{ color: '#ffffff', marginBottom: 12, fontSize: '0.98rem' }}>Community Impact</h4>
            <p style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.78)' }}>
              Powered by Java Spring Boot, React, MySQL 8, and Google Gemini AI for smart surplus
              food matching and urgency prioritization.
            </p>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 12, color: '#a5d6a7', fontSize: '0.88rem' }}>
              <HeartHandshake size={16} />
              <span>Share Food, Spread Happiness</span>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} FoodBridge – AI-Based Food Donation Management System</span>
          <span>Built to reduce food waste</span>
        </div>
      </div>
    </footer>
  );
}
