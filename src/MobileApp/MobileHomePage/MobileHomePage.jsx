import React, { useContext } from "react";
import { NavLink, Outlet } from "react-router-dom";
import "./MobileHomePage.css";
import { UserContext } from "../../UserProvider";

const MobileHomePage = () => {
  const { user } = useContext(UserContext);
  return (
    <div className="home-container">

      {/* Top Navigation */}
      <div className="top-nav">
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

        <NavLink
          to="cycle-process"
          className={({ isActive }) =>
            isActive ? "nav-link active" : "nav-link"
          }
        >
          Cycle Process
        </NavLink>

        {user?.role === "ADMIN" &&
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

export default MobileHomePage;