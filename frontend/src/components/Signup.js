import React, { useRef, useState } from 'react';

function Signup({ onSwitchToLogin }) {
  const orgNameRef = useRef(null);
  const orgIdRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmPasswordRef = useRef(null);
  const [formData, setFormData] = useState({
    orgName: '',
    orgId: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const focusFirstEmptyField = () => {
    if (!formData.orgName.trim()) return orgNameRef.current?.focus();
    if (!formData.orgId.trim()) return orgIdRef.current?.focus();
    if (!formData.password) return passwordRef.current?.focus();
    if (!formData.confirmPassword) return confirmPasswordRef.current?.focus();
    return false;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.orgName || !formData.orgId || !formData.password) {
      setError('Please fill all fields');
      return;
    }
    
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch('http://localhost:5001/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orgName: formData.orgName,
          orgId: formData.orgId,
          password: formData.password
        })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setSuccess('Registration successful! Redirecting to login...');
        setTimeout(() => onSwitchToLogin(), 2000);
      } else {
        setError(data.error);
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
        <h3>Register Organization</h3>
        
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Organization Name *"
            value={formData.orgName}
            onChange={(e) => setFormData({...formData, orgName: e.target.value})}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (!formData.orgName.trim()) return;
                focusFirstEmptyField();
              }
            }}
            ref={orgNameRef}
            disabled={loading}
          />
          <input
            type="text"
            placeholder="Organization ID (unique) *"
            value={formData.orgId}
            onChange={(e) => setFormData({...formData, orgId: e.target.value.toLowerCase()})}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (!formData.orgId.trim()) return;
                focusFirstEmptyField();
              }
            }}
            ref={orgIdRef}
            disabled={loading}
          />
          <input
            type="password"
            placeholder="Password *"
            value={formData.password}
            onChange={(e) => setFormData({...formData, password: e.target.value})}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (!formData.password) return;
                focusFirstEmptyField();
              }
            }}
            ref={passwordRef}
            disabled={loading}
          />
          <input
            type="password"
            placeholder="Confirm Password *"
            value={formData.confirmPassword}
            onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (!formData.confirmPassword) return;
                handleSubmit(e);
              }
            }}
            ref={confirmPasswordRef}
            disabled={loading}
          />
          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">{success}</div>}
          <button type="submit" disabled={loading}>
            {loading ? 'Registering...' : 'Sign Up'}
          </button>
        </form>
        
        <p className="switch-link">
          Already have an account? <button type="button" onClick={onSwitchToLogin}>Login</button>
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
          width: 400px;
          text-align: center;
        }
        .auth-card input {
          width: 100%;
          padding: 12px;
          margin: 10px 0;
          border: 1px solid #ddd;
          border-radius: 8px;
        }
        .auth-card button {
          width: 100%;
          padding: 12px;
          background: #667eea;
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
        }
        .switch-link {
          margin-top: 15px;
          font-size: 14px;
        }
        .switch-link button {
          background: none;
          color: #667eea;
          width: auto;
          padding: 0;
          margin-left: 5px;
          display: inline;
        }
      `}</style>
    </div>
  );
}

export default Signup;