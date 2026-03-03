import React, { useContext, useState } from 'react'
import './DesktopLoginPage.css'
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { loginuser } from '../../Api';
import { UserContext } from '../../UserProvider';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';

const DesktopLoginPage = () => {
    const [showPassword, setShowPassword] = useState(false);
    const { fetchUser } = useContext(UserContext);  
   const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");      // stores success or error
  const [messageType, setMessageType] = useState(""); // "success" or "error"
  
  const navigate = useNavigate();

  const handleLogin = async() => {

    setLoading(true);
    
       try{
              await loginuser({email,password})
               await fetchUser();  
               setMessage("Login successful!");
               setMessageType("success");
               setTimeout(() => {
                 setMessage("");
                   setMessageType("");
           }, 2000);
           //localStorage.setItem("token", response.data);
           setTimeout(() => {
               console.log("navigating to home page...");  // ← add this
               navigate("/home-page");
           }, 1000);
           }
           catch(error){
                const msg = error.response?.data || error.message || "Something went wrong";
           setMessage(msg);  // no need for "Error creating account: " prefix
           setMessageType("error");
           setTimeout(() => {
                 setMessage("");
                   setMessageType("");
           }, 2000);
           }
           finally{
                setLoading(false);
           }
      }
  
    return (
      <div className='DesktopAuth'>
          <h1 className="loginTitle">User Login</h1>
          <input 
            value={email} 
            onChange={(e)=>setEmail(e.target.value)} 
            placeholder='Email'
            type='text'
          />
  
         <div className="passwordWrapper">
          <input
            className="passwordInput"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            type={showPassword ? "text" : "password"}
          />

          <span
            className="passwordIcon"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
          </span>
        </div>
          <p className="forgotPassword">
           <Link to="/forget-password">
               Forgot Password?
           </Link>  
         </p>
          <Button 
            variant="contained" 
            onClick={handleLogin}
            disabled={loading}
          >
  
            {loading ? <CircularProgress size={24} color="inherit"/> : "Login"}
  
          </Button>

           
        {message && (
          <div className="message">
            <p className={messageType === "success" ? "successMessage" : "errorMessage"}>
              {message}
            </p>
          </div>
        )}

          <p className="createAccountText">
                  Don't have an account?{" "}
               <Link to="/create-account" className="createAccountLink">
                  Create Account</Link>
          </p>
  
      </div>
    )
  }

export default DesktopLoginPage