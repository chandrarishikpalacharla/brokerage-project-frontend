import React, { useContext } from 'react';
import { logout } from '../../../Jwt';
import { useNavigate } from 'react-router-dom';
import { UserContext } from '../../../UserProvider';
import './Settings.css';

const Settings = () => {
  const { user, loading } = useContext(UserContext);
  const navigate = useNavigate();

  if (loading) return <p className="mobile-loading">Loading...</p>;
  if (!user) return null;

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.log("logout error:", error);
    } finally {
      navigate("/");
    }
  };

  const initial = user.name.charAt(0).toUpperCase();

  return (
    <div className="mobile-settings-page">

      {/* Top Profile Banner */}
      <div className="mobile-profile-banner">
        <div className="mobile-avatar">{initial}</div>
        <h2 className="mobile-user-name">{user.name}</h2>
        <p className="mobile-user-email">{user.email}</p>
      </div>

      {/* Info Card */}
      <div className="mobile-card">
        <div className="mobile-card-title">Account Info</div>

        <div className="mobile-detail-row">
          <span className="mobile-detail-key">Name</span>
          <span className="mobile-detail-value">{user.name}</span>
        </div>
        <div className="mobile-row-divider" />
        <div className="mobile-detail-row">
          <span className="mobile-detail-key">Email</span>
          <span className="mobile-detail-value">{user.email}</span>
        </div>
      </div>

      {/* Logout Button */}
      <button className="mobile-logout-btn" onClick={handleLogout}>
        Log out
      </button>

    </div>
  );
};

export default Settings;