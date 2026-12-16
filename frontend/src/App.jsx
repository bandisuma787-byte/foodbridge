import React, { useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import DonorDashboard from './pages/DonorDashboard';
import NGODashboard from './pages/NGODashboard';
import AdminDashboard from './pages/AdminDashboard';
import AddDonation from './pages/AddDonation';
import AvailableDonations from './pages/AvailableDonations';
import MyDonations from './pages/MyDonations';
import DonationDetails from './pages/DonationDetails';
import AIRecommendations from './pages/AIRecommendations';
import About from './pages/About';
import { getStoredUser } from './services/api';

export default function App() {
  const [user, setUser] = useState(() => getStoredUser());

  return (
    <div className="app-shell">
      <Navbar user={user} onAuthChange={setUser} />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Home user={user} />} />
          <Route path="/login" element={<Login onAuthChange={setUser} />} />
          <Route path="/register" element={<Register onAuthChange={setUser} />} />
          <Route path="/available-donations" element={<AvailableDonations user={user} />} />
          <Route path="/donations/:id" element={<DonationDetails user={user} />} />
          <Route path="/about" element={<About />} />

          <Route
            path="/donor-dashboard"
            element={
              <ProtectedRoute allowedRoles={['DONOR']} user={user}>
                <DonorDashboard user={user} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/add-donation"
            element={
              <ProtectedRoute allowedRoles={['DONOR']} user={user}>
                <AddDonation user={user} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-donations"
            element={
              <ProtectedRoute allowedRoles={['DONOR']} user={user}>
                <MyDonations user={user} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/ngo-dashboard"
            element={
              <ProtectedRoute allowedRoles={['NGO']} user={user}>
                <NGODashboard user={user} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin-dashboard"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']} user={user}>
                <AdminDashboard user={user} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/ai-recommendations"
            element={
              <ProtectedRoute allowedRoles={['DONOR', 'NGO', 'ADMIN']} user={user}>
                <AIRecommendations user={user} />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
