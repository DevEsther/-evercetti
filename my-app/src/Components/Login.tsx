import React, { useState } from "react";

const Login = ({ onLogin }: any) => { 
  const [loading, setLoading] = useState(false);

  const handleLogin = () => {
    setLoading(true);
    setTimeout(() => {
      onLogin();
      setLoading(false);
    }, 1000);
  };

  return (
    <>
      <style>{`
        .login-fancy-bg { 
          background: radial-gradient(circle at center, #0a1931 0%, #050b1e 100%); 
          min-height: 100vh; 
          display: flex; 
          align-items: center; 
          justify-content: center;
          padding: 20px;
        }

        .glass-card { 
          background: rgba(255, 255, 255, 0.04); 
          backdrop-filter: blur(15px); 
          border: 1px solid rgba(255,255,255,0.1); 
          border-radius: 28px; 
          padding: 40px;
          width: 100%;
          max-width: 360px;
          box-shadow: 0 25px 50px rgba(0,0,0,0.5); 
        }

        @media (max-width: 480px) {
          .glass-card {
            padding: 28px 22px;
          }
        }

        .login-input {
          background: rgba(0,0,0,0.2) !important;
          border: 1px solid rgba(255,255,255,0.1) !important;
          color: white !important;
        }
      `}</style>

      <div className="login-fancy-bg">
        <div className="glass-card text-center">
          <div className="mb-4 d-inline-block p-3 rounded-circle" style={{background: 'rgba(14, 165, 233, 0.15)', border: '1px solid #0ea5e9'}}>
            <i className="bi bi-cpu text-info fs-2"></i>
          </div>

          <h3 className="text-white fw-bold mb-1">Evercetti</h3>
          <p className="text-muted small mb-4">Secure Admin Access</p>

          <div className="text-start mb-3">
            <label className="text-muted small mb-1 ms-1">Email</label>
            <input className="form-control login-input py-2" placeholder="admin@evercetti.io" />
          </div>

          <div className="text-start mb-4">
            <label className="text-muted small mb-1 ms-1">Password</label>
            <input type="password" className="form-control login-input py-2" placeholder="••••••••" />
          </div>

          <button
            className="btn btn-info w-100 py-2 fw-bold text-white"
            onClick={handleLogin}
            disabled={loading}
          >
            {loading ? <span className="spinner-border spinner-border-sm me-2"></span> : "Sign In"}
          </button>
        </div>
      </div>
    </>
  );
};

export default Login;
