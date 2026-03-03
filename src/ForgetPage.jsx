import { useRef, useState } from "react";
import "./ForgetPage.css";
import { forgetpassword, otpVerification, passwordchange } from "./Api";
import { useNavigate } from "react-router-dom";

/* ── TOAST COMPONENT ── */
const Toast = ({ message, type }) => {
  if (!message) return null;
  return (
    <div className={`message ${type === "error" ? "errorMessage" : "successMessage"}`}>
      {type === "error" ? "⚠️  " : "✅  "}{message}
    </div>
  );
};

/* ── STEP INDICATOR COMPONENT ── */
const StepIndicator = ({ step }) => {
  return (
    <div className="stepsRow">
      {[1, 2, 3].map((s, idx) => (
        <div key={s} style={{ display: "flex", alignItems: "center", flex: idx < 2 ? 1 : "unset" }}>
          <div className={`stepCircle ${step === idx ? "stepCircleActive" : ""} ${step > idx ? "stepCircleDone" : ""}`}>
            {step > idx ? "✓" : s}
          </div>
          {idx < 2 && (
            <div className={`stepLine ${step > idx ? "stepLineDone" : ""}`} />
          )}
        </div>
      ))}
    </div>
  );
};

/* ── MAIN COMPONENT ── */
const ForgetPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [step, setStep] = useState(0); // 0=email, 1=otp, 2=password, 3=success
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ message: "", type: "" });

  // ── show toast for 3 seconds then hide ──
  const showToast = (message, type = "error") => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: "", type: "" }), 3000);
  };

  const handleSendOtp = async () => {

  if (!email.includes("@")) {
    showToast("Enter a valid email.", "error");
    return;
  }

  try {
    setLoading(true);

    await forgetpassword(email);   // wait for backend response

    setStep(1);
    showToast("OTP sent to your email!", "success");

  } catch (error) {
    showToast("Failed to send OTP. Try again.", "error");
  } finally {
    setLoading(false);
  }
};
  const inputref = useRef([]);

  const handleOtpChange = (value, index) => {
    if (!/^[0-9]?$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    if (value && index < 5) {
      inputref.current[index + 1]?.focus();
    }
  };

  const handleOtpVerify = async () => {
    if (otp.join("").length < 6) {
        showToast("Enter all 6 digits.", "error");
        return;
    }
    try {
        setLoading(true);
        await otpVerification(email, otp.join(""));  // ← join array to string
        setStep(2);
        showToast("OTP verified!", "success");        // ← add message and type
    } catch (error) {
        const msg = error.response?.data || "Invalid OTP";  // ← fix error reading
        showToast(msg, "error");
        setOtp(["", "", "", "", "", ""])
        if (msg.includes("Too many attempts")) {
        setTimeout(() => {
            setStep(0);          // ← go back to email screen
            setEmail("");        // ← clear email too
        }, 2000);                // ← wait 2s so user sees the toast
    }
    } finally {
        setLoading(false);
    }
};

  const handleResetPassword = async () => {
  if (newPassword.length < 8) {
    showToast("Password must be 8+ characters.", "error");
    return;
  }

  if (newPassword !== confirmPassword) {
    showToast("Passwords don't match.", "error");
    return;
  }

  try {
    setLoading(true);

    const { data } = await passwordchange(email, newPassword);
    showToast(data, "success");
    setStep(3);                       // move to success screen

  } catch (error) {
    const msg = error.response?.data || "Something went wrong.";  // ← fix error reading
    showToast(msg, "error");
    if (msg.includes("OTP expired. Please request a new one.")) {
        setTimeout(() => {
            setStep(0);          // ← go back to email screen
            setEmail("");        // ← clear email too
        }, 2000);  
      }
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="page">

      {/* TOAST — sits fixed at top center */}
      <Toast message={toast.message} type={toast.type} />

      <div className="card">

        {/* STEP INDICATOR — only on steps 0,1,2 */}
        {step < 3 && <StepIndicator step={step} />}

        {/* ── STEP 0: EMAIL ── */}
        {step === 0 && (
          <div>
            <div className="title">Forgot Password?</div>
            <div className="subtitle">Enter your email and we'll send you an OTP to verify.</div>

            <label className="label">Email Address</label>
            <input
              className="input"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendOtp()}
            />

            <button
              className="btn"
              onClick={handleSendOtp}
              disabled={loading}
            >
              {loading ? "Sending OTP..." : "Send OTP →"}
            </button>
          </div>
        )}

        {/* ── STEP 1: OTP ── */}
        {step === 1 && (
          <div>
            <div className="title">Enter OTP</div>
            <div className="subtitle">
              We sent a 6-digit code to{" "}
              <strong style={{ color: "#4f46e5" }}>{email}</strong>
            </div>

            <div className="otpWrap">
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => inputref.current[i] = el}
                  maxLength="1"
                  value={digit}
                  onChange={(e) => handleOtpChange(e.target.value, i)}
                  className={`otpInput ${digit ? "filled" : ""}`}
                />
              ))}
            </div>

            <button
              className="btn"
              onClick={handleOtpVerify}
              disabled={loading}
            >
              {loading ? "Verifying..." : "Verify OTP →"}
            </button>
          </div>
        )}

        {/* ── STEP 2: NEW PASSWORD ── */}
        {step === 2 && (
          <div>
            <div className="title">New Password</div>
            <div className="subtitle">Create a strong new password for your account.</div>

            <label className="label">New Password</label>
            <input
              className="input"
              type="password"
              placeholder="Min. 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />

            <label className="label">Confirm Password</label>
            <input
              className="input"
              type="password"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleResetPassword()}
            />

            <button
              className="btn"
              onClick={handleResetPassword}
              disabled={loading}
            >
              {loading ? "Resetting..." : "Reset Password →"}
            </button>
          </div>
        )}

        {/* ── STEP 3: SUCCESS ── */}
        {step === 3 && (
          <div className="successBox">
            <div className="successIcon">🎉</div>
            <div className="successTitle">Password Reset!</div>
            <div className="successSub">
              Your password has been changed successfully. You can now log in.
            </div>
            <button
              className="btn"
              style={{ marginTop: "24px" }}
              onClick={() => navigate("/")}
            >
              Back to Login →
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

export default ForgetPage;