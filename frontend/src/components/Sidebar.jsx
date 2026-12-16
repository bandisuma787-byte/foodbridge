import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  PackageCheck,
  Search,
  Sparkles,
  ShieldCheck,
  Users,
  Building2,
} from 'lucide-react';
import { getStoredUser } from '../services/api';

export default function Sidebar({ user }) {
  const currentUser = user || getStoredUser();
  if (!currentUser) return null;

  const role = currentUser.role;

  const donorLinks = [
    { to: '/donor-dashboard', label: 'Donor Overview', icon: <LayoutDashboard size={18} /> },
    { to: '/add-donation', label: 'Add Food Donation', icon: <PlusCircle size={18} /> },
    { to: '/my-donations', label: 'My Donations', icon: <PackageCheck size={18} /> },
    { to: '/ai-recommendations', label: 'AI Recommendations', icon: <Sparkles size={18} /> },
    { to: '/available-donations', label: 'Browse All Food', icon: <Search size={18} /> },
  ];

  const ngoLinks = [
    { to: '/ngo-dashboard', label: 'NGO Dashboard', icon: <LayoutDashboard size={18} /> },
    { to: '/available-donations', label: 'Available Donations', icon: <Search size={18} /> },
    { to: '/ai-recommendations', label: 'AI Priority & Match', icon: <Sparkles size={18} /> },
  ];

  const adminLinks = [
    { to: '/admin-dashboard', label: 'Admin Overview', icon: <LayoutDashboard size={18} /> },
    { to: '/available-donations', label: 'All Food Listings', icon: <PackageCheck size={18} /> },
    { to: '/ai-recommendations', label: 'AI Logistics Tools', icon: <Sparkles size={18} /> },
  ];

  const links = role === 'DONOR' ? donorLinks : role === 'NGO' ? ngoLinks : adminLinks;

  return (
    <aside className="sidebar">
      <div className="sidebar-role-card">
        <div className="sidebar-role-title">
          {role === 'DONOR' ? 'Food Donor Portal' : role === 'NGO' ? 'NGO Rescue Portal' : 'Admin Control Center'}
        </div>
        <div className="sidebar-user-name">
          {currentUser.organizationName || currentUser.fullName}
        </div>
        {role === 'NGO' && (
          <div style={{ marginTop: 6 }}>
            <span className={`badge ${currentUser.verified ? 'badge-verified' : 'badge-pending'}`}>
              {currentUser.verified ? (
                <>
                  <ShieldCheck size={12} /> Verified NGO
                </>
              ) : (
                <>
                  <Building2 size={12} /> Verification Pending
                </>
              )}
            </span>
          </div>
        )}
        {role === 'ADMIN' && (
          <div style={{ marginTop: 6, fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Users size={13} /> Full Platform Access
          </div>
        )}
      </div>

      {links.map((item) => (
        <NavLink key={item.to} to={item.to} className="sidebar-link">
          {item.icon}
          <span>{item.label}</span>
        </NavLink>
      ))}
    </aside>
  );
}
