import React, { useRef, useState } from 'react';

function Login({ onLogin, onSwitchToSignup }) {
  const orgIdRef = useRef(null);
  const passwordRef = useRef(null);
  const [orgId, setOrgId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const focusNextEmptyField = () => {
    if (!orgId.trim()) {
      orgIdRef.current?.focus();
      return true;
    }

    if (!password) {
      passwordRef.current?.focus();
      return true;
    }

    return false;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!orgId || !password) {
      setError('Please enter Organization ID and Password');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch('http://localhost:5001/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId: orgId.toLowerCase(), password })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('organization', data.organization.id);
        onLogin(data.organization);
      } else {
        setError(data.error || 'Login failed');
      }
    } catch (err) {
      setError('Cannot connect to server');
    }
    
    setLoading(false);
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>🎯 SkillGraph</h1>
        <h3>Organization Login</h3>
        
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Organization ID"
            value={orgId}
            onChange={(e) => setOrgId(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                passwordRef.current?.focus();
              }
            }}
            ref={orgIdRef}
            disabled={loading}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (!focusNextEmptyField()) {
                  handleSubmit(e);
                }
              }
            }}
            ref={passwordRef}
            disabled={loading}
          />
          {error && <div className="error-message">{error}</div>}
          <button type="submit" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        
        <p className="switch-link">
          Don't have an account?{' '}
          <button type="button" onClick={onSwitchToSignup}>
            Sign Up
          </button>
        </p>
      </div>
      
      <style>{`
        .auth-container {
          min-height: 100vh;
          display: flex;
          justify-content: center;
          align-items: center;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }
        .auth-card {
          background: white;
          padding: 40px;
          border-radius: 16px;
          box-shadow: 0 10px 40px rgba(0,0,0,0.2);
          width: 400px;
          text-align: center;
        }
        .auth-card h1 {
          color: #667eea;
          margin-bottom: 10px;
        }
        .auth-card h3 {
          color: #333;
          margin-bottom: 20px;
        }
        .auth-card input {
          width: 100%;
          padding: 12px;
          margin: 10px 0;
          border: 1px solid #ddd;
          border-radius: 8px;
          font-size: 14px;
        }
        .auth-card button {
          width: 100%;
          padding: 12px;
          background: #667eea;
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-size: 16px;
          margin-top: 10px;
        }
        .auth-card button:hover:not(:disabled) {
          background: #5a67d8;
        }
        .auth-card button:disabled {
          background: #a0aec0;
          cursor: not-allowed;
        }
        .error-message {
          background: #fed7d7;
          color: #c53030;
          padding: 10px;
          border-radius: 8px;
          margin: 10px 0;
          font-size: 14px;
        }
        .switch-link {
          margin-top: 20px;
          font-size: 14px;
          color: #4a5568;
        }
        .switch-link button {
          background: none;
          color: #667eea;
          width: auto;
          padding: 0;
          margin-left: 5px;
          display: inline;
          font-size: 14px;
        }
        .switch-link button:hover {
          text-decoration: underline;
          background: none;
        }
      `}</style>
    </div>
  );
}

export default Login;