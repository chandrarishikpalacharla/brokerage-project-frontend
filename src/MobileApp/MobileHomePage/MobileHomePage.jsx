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



//jwt code
// const MobileHomePage = () => {
//     const { user, loading } = useContext(UserContext);
//     const navigate = useNavigate();
//     const [timer,setTimer] = useState(0);

//     useEffect(() => {
//         if (!getToken()) {
//             navigate("/");
//             return;
//         }
//         if (getTokenExpiry()) {
//             logout();
//             navigate("/");
//             return;
//         }

//         const interval = setInterval(() => {
//             if (!getToken()) {          // ← added ()
//                 clearInterval(interval);
//                 navigate("/");
//                 return;
//             }
//             if (getTokenExpiry()) {     // ← added ()
//                 clearInterval(interval);
//                 logout();
//                 navigate("/");
//             }
//             const payload = getTokenPayLoad();
//             if(payload){
//                const now=Date.now()/1000;
//                const remaining = Math.floor(payload.exp-now);
//                setTimer(remaining);
//             }
//             refreshtokenexpiry();
//         }, 1000);

//         return () => {
//             clearInterval(interval);
//         }
//     }, [navigate]);

//     if (loading) return <p>Loading...</p>
//     if (!user) return null;

//     const handleLogout = () => {
//         logout();
//         navigate("/");
//     }

//         // convert seconds to minutes and seconds
//     const minutes = Math.floor(timer / 60);
//     const seconds = timer % 60;

//     return (
//         <div>
//             <h1>Welcome {user.name}!</h1>
//             <p>{user.email}</p>
//             {/* timer display */}
//             <p style={{ color: timer < 60 ? 'red' : 'green' }}>
//                 Session expires in: {minutes}m {seconds}s
//             </p>
//             <button onClick={handleLogout}>Logout</button>
//         </div>
//     )
// }

export default MobileHomePage;