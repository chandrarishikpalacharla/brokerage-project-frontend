import React, { useState } from 'react';
import './DesktopLoginPage.css'; // Reuse the same CSS
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import { Link } from 'react-router-dom';
import { registerUser } from '../../Api';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';

const DesktopCreateAccount = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
   const [message, setMessage] = useState("");      // stores success or error
  const [messageType, setMessageType] = useState(""); // "success" or "error"
  

  const handleCreateAccount = async () => {
      setLoading(true);
      setMessage("");       // clear previous messages
      setMessageType("");
  
      try {
          await registerUser({ name, email, password });
          setMessage("Account created successfully!");
          setMessageType("success");
  
            // Clear message after 2 seconds
          setTimeout(() => {
              setMessage("");
              setMessageType("");
          }, 2000);
      }  catch (error) {
      // error.response.data is already "Email already exists" etc.
      const msg = error.response?.data || error.message || "Something went wrong";
      setMessage(msg);  // no need for "Error creating account: " prefix
      setMessageType("error");
  
        // Clear message after 2 seconds
          setTimeout(() => {
              setMessage("");
              setMessageType("");
          }, 2000);
  } finally {
          setLoading(false);
      }
  };

  return (
    <div className='DesktopAuth'>
        <h1 className="loginTitle">Create Account</h1>

        <input 
          value={name} 
          onChange={(e)=>setName(e.target.value)} 
          placeholder='Full Name'
          type='text'
        />

        <input 
          value={email} 
          onChange={(e)=>setEmail(e.target.value)} 
          placeholder='Email'
          type='email'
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

        <Button 
          variant="contained" 
          onClick={handleCreateAccount}
          disabled={loading}
        >
          {loading ? <CircularProgress size={24} color="inherit"/> : "Create Account"}
        </Button>

        
        {message && (
          <div className="message">
            <p className={messageType === "success" ? "successMessage" : "errorMessage"}>
              {message}
            </p>
          </div>
        )}


        <p className="createAccountText">
          Already have an account?{" "}
          <Link to="/" className="createAccountLink">
            Login
          </Link>
        </p>
    </div>
  )
}

export default DesktopCreateAccount;