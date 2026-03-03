import React, { useContext } from 'react';
import { logout } from '../../../Jwt';
import { useNavigate } from 'react-router-dom';
import { UserContext } from '../../../UserProvider';
import './DesktopSettings.css';

const DesktopSettings = () => {
  const { user, loading } = useContext(UserContext);
  const navigate = useNavigate();

  if (loading) return <p className="settings-loading">Loading...</p>;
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

  const initials = user.name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="desktop-settings-page">
      <div className="desktop-settings-header">
        <h1 className="desktop-settings-title">Settings</h1>
        <p className="desktop-settings-subtitle">Manage your account and preferences</p>
      </div>

      <div className="desktop-divider" />

      {/* Profile Section */}
      <section className="desktop-section">
        <div className="desktop-section-label">Profile</div>
        <div className="desktop-section-body">
          <div className="desktop-profile-row">
            <div className="desktop-avatar">{initials}</div>
            <div className="desktop-profile-info">
              <div className="desktop-user-name">{user.name}</div>
              <div className="desktop-user-email">{user.email}</div>
            </div>
          </div>
        </div>
      </section>

      <div className="desktop-divider" />

      {/* Account Section */}
      <section className="desktop-section">
        <div className="desktop-section-label">Account</div>
        <div className="desktop-section-body">
          <div className="desktop-field-row">
            <span className="desktop-field-key">Full name</span>
            <span className="desktop-field-value">{user.name}</span>
          </div>
          <div className="desktop-inline-divider" />
          <div className="desktop-field-row">
            <span className="desktop-field-key">Email address</span>
            <span className="desktop-field-value">{user.email}</span>
          </div>
        </div>
      </section>

      <div className="desktop-divider" />

      {/* Session Section */}
      <section className="desktop-section">
        <div className="desktop-section-label">Session</div>
        <div className="desktop-section-body">
          <div className="desktop-logout-row">
            <div className="desktop-logout-text">
              <div className="desktop-logout-title">Log out</div>
              <div className="desktop-logout-sub">You'll be signed out of your account</div>
            </div>
            <button className="desktop-logout-btn" onClick={handleLogout}>
              Log out
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default DesktopSettings;