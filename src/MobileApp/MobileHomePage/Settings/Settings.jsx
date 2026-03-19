import React, { useContext, useEffect, useState } from 'react';
import { logout } from '../../../Jwt';
import { useNavigate } from 'react-router-dom';
import { UserContext } from '../../../UserProvider';
import {getMyChain } from '../../../Api';
import './Settings.css';

const Settings = () => {
  const { user, loading } = useContext(UserContext);
  const navigate = useNavigate();
  const [chain, setChain] = useState([]);
  const [chainLoading, setChainLoading] = useState(true);

  useEffect(() => {
    if (!user?.email) return;
    getMyChain()
      .then(r => setChain(r.data))
      .catch(() => setChain([]))
      .finally(() => setChainLoading(false));
  }, [user]);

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

      {/* Account Info Card */}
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
        <div className="mobile-row-divider" />
        <div className="mobile-detail-row">
          <span className="mobile-detail-key">Role</span>
          <span className="mobile-detail-value">{user.role}</span>
        </div>
      </div>

      {/* Approval Flow Card */}
      <div className="mobile-card">
        <div className="mobile-card-title">My Approval Flow</div>

        {chainLoading && (
          <p className="mobile-detail-value" style={{ padding: '8px 0', color: '#999' }}>
            Loading flow...
          </p>
        )}

        {!chainLoading && chain.length === 0 && (
          <p className="mobile-detail-value" style={{ padding: '8px 0', color: '#999' }}>
            No approval flow assigned yet. Contact your admin.
          </p>
        )}

        {!chainLoading && chain.length > 0 && (
          <div className="mobile-flow-chain">
            {chain.map((step, i) => (
              <React.Fragment key={i}>
                {/* Step row */}
                <div className="mobile-flow-step">
                  <div className="mobile-flow-badge">{step.stepOrder}</div>
                  <div className="mobile-flow-info">
                    <div className="mobile-flow-email">{step.approverEmail}</div>
                    <div className="mobile-flow-label">Step {step.stepOrder} Approver</div>
                  </div>
                  <div className="mobile-flow-role-tag">
                    {step.approverRole || 'Approver'}
                  </div>
                </div>

                {/* Arrow between steps */}
                {i < chain.length - 1 && (
                  <div className="mobile-flow-arrow">↓</div>
                )}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>

      {/* Logout Button */}
      <button className="mobile-logout-btn" onClick={handleLogout}>
        Log out
      </button>

    </div>
  );
};

export default Settings;