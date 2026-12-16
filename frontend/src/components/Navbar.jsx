import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Leaf,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  Sparkles,
  Bell,
  CheckCheck,
  Radio,
} from 'lucide-react';
import { clearStoredAuth, getStoredUser, notificationsAPI } from '../services/api';
import {
  getLiveConnected,
  LIVE_EVENT_NAME,
  LIVE_STATUS_EVENT,
  startLiveStream,
} from '../services/realtime';

export default function Navbar({ user, onAuthChange }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [liveConnected, setLiveConnected] = useState(getLiveConnected());
  const [liveToast, setLiveToast] = useState(null);

  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const currentUser = user || getStoredUser();

  const loadNotifications = useCallback(async () => {
    const token = localStorage.getItem('foodbridge_token');
    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const [listRes, countRes] = await Promise.all([
        notificationsAPI.getAll(),
        notificationsAPI.getUnreadCount(),
      ]);
      setNotifications(Array.isArray(listRes.data) ? listRes.data : []);
      setUnreadCount(countRes.data?.unreadCount || 0);
    } catch {
      // silent if offline
    }
  }, []);

  useEffect(() => {
    const cleanup = startLiveStream();
    const onStatus = (e) => setLiveConnected(Boolean(e.detail?.connected));
    const onLiveEvent = (e) => {
      const payload = e.detail;
      if (payload?.title) {
        setLiveToast(payload);
        setTimeout(() => {
          setLiveToast((prev) => (prev === payload ? null : prev));
        }, 5500);
      }
      loadNotifications();
    };

    window.addEventListener(LIVE_STATUS_EVENT, onStatus);
    window.addEventListener(LIVE_EVENT_NAME, onLiveEvent);

    return () => {
      cleanup();
      window.removeEventListener(LIVE_STATUS_EVENT, onStatus);
      window.removeEventListener(LIVE_EVENT_NAME, onLiveEvent);
    };
  }, [loadNotifications]);

  useEffect(() => {
    loadNotifications();
  }, [currentUser?.id, loadNotifications]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getDashboardPath = (role) => {
    if (role === 'DONOR') return '/donor-dashboard';
    if (role === 'NGO') return '/ngo-dashboard';
    if (role === 'ADMIN') return '/admin-dashboard';
    return '/';
  };

  const handleLogout = () => {
    clearStoredAuth();
    if (onAuthChange) onAuthChange(null);
    setMenuOpen(false);
    setNotifOpen(false);
    navigate('/login');
  };

  const handleMarkRead = async (notif) => {
    try {
      if (!notif.read) {
        await notificationsAPI.markRead(notif.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      }
      if (notif.donationId) {
        setNotifOpen(false);
        navigate(`/donations/${notif.donationId}`);
      }
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsAPI.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link to="/" className="brand-logo" onClick={closeMenu}>
              <span className="brand-icon">
                <Leaf size={22} />
              </span>
              <span>FoodBridge</span>
            </Link>
            <span
              className={`live-pill ${liveConnected ? 'online' : 'offline'}`}
              title={liveConnected ? 'Connected to real-time updates' : 'Reconnecting live stream...'}
            >
              <Radio size={12} />
              {liveConnected ? 'LIVE' : 'SYNC'}
            </span>
          </div>

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <nav className={`nav-links ${menuOpen ? 'open' : ''}`}>
            <NavLink to="/" className="nav-link" onClick={closeMenu}>
              Home
            </NavLink>
            <NavLink to="/available-donations" className="nav-link" onClick={closeMenu}>
              Available Food
            </NavLink>
            {currentUser?.role === 'DONOR' && (
              <NavLink to="/add-donation" className="nav-link" onClick={closeMenu}>
                Donate Food
              </NavLink>
            )}
            {currentUser && (
              <NavLink to="/ai-recommendations" className="nav-link" onClick={closeMenu}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Sparkles size={15} /> AI Insights
                </span>
              </NavLink>
            )}
            <NavLink to="/about" className="nav-link" onClick={closeMenu}>
              About
            </NavLink>
          </nav>

          <div className={`nav-actions ${menuOpen ? 'open' : ''}`}>
            {currentUser ? (
              <>
                <div className="notif-wrap" ref={dropdownRef}>
                  <button
                    type="button"
                    className="notif-bell-btn"
                    onClick={() => {
                      setNotifOpen((prev) => !prev);
                      loadNotifications();
                    }}
                    aria-label="Notifications"
                  >
                    <Bell size={18} />
                    {unreadCount > 0 && <span className="notif-count">{unreadCount}</span>}
                  </button>

                  {notifOpen && (
                    <div className="notif-dropdown">
                      <div className="notif-dropdown-head">
                        <strong>Notifications</strong>
                        {unreadCount > 0 && (
                          <button type="button" className="notif-read-all" onClick={handleMarkAllRead}>
                            <CheckCheck size={14} /> Mark all read
                          </button>
                        )}
                      </div>
                      {notifications.length === 0 ? (
                        <div className="notif-empty">No notifications yet.</div>
                      ) : (
                        <div className="notif-list">
                          {notifications.map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              className={`notif-item ${n.read ? '' : 'unread'}`}
                              onClick={() => handleMarkRead(n)}
                            >
                              <div className="notif-item-title">{n.title}</div>
                              <div className="notif-item-msg">{n.message}</div>
                              <div className="notif-item-time">
                                {new Date(n.createdAt).toLocaleString()}
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <Link
                  to={getDashboardPath(currentUser.role)}
                  className="user-pill"
                  onClick={closeMenu}
                >
                  <LayoutDashboard size={15} />
                  <span>{currentUser.organizationName || currentUser.fullName}</span>
                  <span style={{ opacity: 0.7 }}>({currentUser.role})</span>
                </Link>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                  <LogOut size={15} />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary btn-sm" onClick={closeMenu}>
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm" onClick={closeMenu}>
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {liveToast && (
        <div className="live-toast" role="status">
          <div className="live-toast-head">
            <span>🟢 {liveToast.title}</span>
            <button type="button" onClick={() => setLiveToast(null)}>
              ✕
            </button>
          </div>
          <p>{liveToast.message}</p>
          {liveToast.donationId && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ marginTop: 6 }}
              onClick={() => {
                const id = liveToast.donationId;
                setLiveToast(null);
                navigate(`/donations/${id}`);
              }}
            >
              View Donation
            </button>
          )}
        </div>
      )}
    </>
  );
}
