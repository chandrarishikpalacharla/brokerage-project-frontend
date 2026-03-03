import { useContext } from 'react';
import './DesktopHomePage.css'
import { NavLink, Outlet } from 'react-router-dom';
import { UserContext } from '../../UserProvider';


const DesktopHomePage = () => {
  const {user}= useContext(UserContext)
   return (
    <div className="Desktop-container">
      
      {/* Top Navigation */}
      <div className="side-nav">
        <NavLink
          to="dashboard"
          className={({ isActive }) =>
            isActive ? "nav-link active" : "nav-link"
          }
        >
          Dashboard
        </NavLink>
        <NavLink
                  to="upload"
                  className={({ isActive }) =>
                    isActive ? "nav-link active" : "nav-link"
                  }
                >
                  Uploads
                </NavLink>
                {user?.role==="ADMIN" &&
                <NavLink
                  to="admin"
                  className={({ isActive }) =>
                    isActive ? "nav-link active" : "nav-link"
                  }
                >
                  Admin
                </NavLink>
              }
              <NavLink
          to="settings"
          className={({ isActive }) =>
            isActive ? "nav-link active" : "nav-link"
          }
        >
          Settings
        </NavLink>
      </div>

      {/* Child content renders here */}
      <div className="content">
        <Outlet />
      </div>

    </div>
  );
};
export default DesktopHomePage