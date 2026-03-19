import { NavLink, Outlet, useLocation } from 'react-router-dom'

const FileUpload = () => {
  const location = useLocation();
  // Matches both /home-page/upload and /home-page/upload/userupload
const isUserUploadActive =
  location.pathname === "/home-page/upload" ||
  location.pathname === "/home-page/upload/userupload"

  return (
    <div className='upload-container'>
      <div className="upload-nav">

        <NavLink
          to="userupload"
          className={isUserUploadActive ? "nav-link active" : "nav-link"}
        >
          UserUpload
        </NavLink>

        <NavLink
          to="generatefile"
          className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
        >
          GenerateFile
        </NavLink>

      </div>
      <div className="content">
        <Outlet />
      </div>
    </div>
  )
}

export default FileUpload