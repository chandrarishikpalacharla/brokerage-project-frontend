import React from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import './DesktopUploads.css'

const DesktopUploads = () => {
  return (
    <div className='upload-container'>
      <div className="upload-nav">
      <NavLink
                to="userupload"
                className={({ isActive }) =>
                  isActive ? "nav-link active" : "nav-link"
                }
              >
                UserUpload
      </NavLink>

      <NavLink
                to="generatefile"
                className={({ isActive }) =>
                  isActive ? "nav-link active" : "nav-link"
                }
              >
                GenerateFile
      </NavLink>
      </div>
      {/* Child content renders here */}
      <div className="content">
        <Outlet />
      </div>
    </div>
  )
}

export default DesktopUploads