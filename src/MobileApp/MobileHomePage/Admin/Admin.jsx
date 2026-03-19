import React, { useState } from 'react'
import AdminUserManagement from './AdminUserManagement'
import AdminApprovalChain from './AdminApprovalChain'
import './Admin.css'


const Admin = () => {
  const [tab, setTab] = useState('users')

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h2 className="admin-title">Admin Panel</h2>
      </div>

      <div className="admin-tabs">
        <button
          className={`admin-tab ${tab === 'users' ? 'admin-tab--active' : ''}`}
          onClick={() => setTab('users')}
        >
          User Management
        </button>
        <button
          className={`admin-tab ${tab === 'chain' ? 'admin-tab--active' : ''}`}
          onClick={() => setTab('chain')}
        >
          Approval Chain
        </button>
      </div>

      <div className="admin-content">
        {tab === 'users' && <AdminUserManagement />}
        {tab === 'chain' && <AdminApprovalChain />}
      </div>
    </div>
  )
}

export default Admin