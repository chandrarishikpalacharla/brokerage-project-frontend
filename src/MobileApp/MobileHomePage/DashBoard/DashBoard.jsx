import React from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import './DashBoard.css'

const DashBoard = () => {
  return (
    <div className="dashboard-container">
      <div className="dashboard-tabs">
        <NavLink
          to="upload"
          className={({ isActive }) =>
            isActive ? "dashboard-tab active" : "dashboard-tab"
          }
        >
          Upload Dashboard
        </NavLink>
        <NavLink
          to="approval"
          className={({ isActive }) =>
            isActive ? "dashboard-tab active" : "dashboard-tab"
          }
        >
          Approvals
        </NavLink>
      </div>
      <div className="dashboard-content">
        <Outlet />
      </div>
    </div>
  )
}

export default DashBoard