import React, { useState, useEffect } from 'react';
import './App.css';
import Login from './components/Login';
import Signup from './components/Signup';
import CreateUser from './components/CreateUser';
import AddSkill from './components/AddSkill';
import RateUser from './components/RateUser';
import GraphView from './components/GraphView';
import Stats from './components/Stats';
import * as api from './services/api';

function App() {
  // Add these new states
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showSignup, setShowSignup] = useState(false);
  const [organization, setOrganization] = useState(null);
  
  // Existing states
  const [users, setUsers] = useState([]);
  const [graphData, setGraphData] = useState({ nodes: [], edges: [], skillRatingsMap: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Check if already logged in
  useEffect(() => {
    const token = localStorage.getItem('token');
    const org = localStorage.getItem('organization');
    if (token && org) {
      setOrganization({ id: org });
      setIsLoggedIn(true);
      api.setAuthToken(token);
      loadAllData();
    } else {
      setLoading(false);
    }
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    setError('');
    
    const usersResult = await api.getUsers();
    if (usersResult.success) {
      setUsers(usersResult.data);
    } else {
      setError('Failed to load users');
    }
    
    const graphResult = await api.getGraphData();
    if (graphResult.success) {
      setGraphData(graphResult.data);
    } else {
      setError('Failed to load graph');
    }
    
    setLoading(false);
  };

  // Add login handler
  const handleLogin = (org) => {
    setOrganization(org);
    setIsLoggedIn(true);
    setShowSignup(false);
    const token = localStorage.getItem('token');
    if (token) {
      api.setAuthToken(token);
    }
    loadAllData();
  };

  // Add logout handler
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('organization');
    api.removeAuthToken();
    setIsLoggedIn(false);
    setOrganization(null);
    setUsers([]);
    setGraphData({ nodes: [], edges: [], skillRatingsMap: {} });
  };

  const handleUserCreated = async (name) => {
    const result = await api.createUser(name);
    if (result.success) {
      await loadAllData();
    }
    return result;
  };

  const handleSkillAdded = async (userId, skillName) => {
    const result = await api.addSkill(userId, skillName);
    if (result.success) {
      await loadAllData();
    }
    return result;
  };

  const handleSkillRatingSubmitted = async (fromUserId, toUserId, skillName, rating, comment) => {
    const result = await api.submitSkillRating(fromUserId, toUserId, skillName, rating, comment);
    if (result.success) {
      await loadAllData();
    }
    return result;
  };

  const handleReset = async () => {
    if (window.confirm('Delete all users, skills, and ratings for your organization? This cannot be undone!')) {
      const result = await api.resetDatabase();
      if (result.success) {
        await loadAllData();
        alert('Organization data reset successfully!');
      } else {
        alert('Failed to reset database: ' + result.error);
      }
    }
  };

  // Show Login/Signup if not logged in
  if (!isLoggedIn) {
    return showSignup ? (
      <Signup onSwitchToLogin={() => setShowSignup(false)} />
    ) : (
      <Login onLogin={handleLogin} onSwitchToSignup={() => setShowSignup(true)} />
    );
  }

  if (loading) {
    return (
      <div className="App">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="App">
      <header className="header">
        <h1>🎯 SkillGraph - {organization?.name || organization?.id}</h1>
        <div>
          <button type="button" onClick={handleLogout} className="logout-btn">Logout</button>
          <button type="button" onClick={handleReset} className="reset-btn">Reset</button>
        </div>
      </header>
      
      {error && <div className="global-error">{error}</div>}
      
      <div className="container">
        <div className="left-panel">
          <CreateUser onUserCreated={handleUserCreated} />
          <AddSkill users={users} onSkillAdded={handleSkillAdded} />
          <RateUser users={users} onSkillRatingSubmitted={handleSkillRatingSubmitted} />
          <Stats nodes={graphData.nodes} edges={graphData.edges} skillRatingsMap={graphData.skillRatingsMap} />
        </div>
        
        <div className="right-panel">
          <GraphView 
            nodes={graphData.nodes} 
            edges={graphData.edges} 
            skillRatingsMap={graphData.skillRatingsMap}
          />
        </div>
      </div>
    </div>
  );
}

export default App;