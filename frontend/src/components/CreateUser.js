import React, { useState } from 'react';

function CreateUser({ onUserCreated }) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const trimmedName = name.trim();
    
    if (!trimmedName) {
      setError('Please enter a name');
      return;
    }
    
    setLoading(true);
    setError('');
    
    const result = await onUserCreated(trimmedName);
    
    if (result.success) {
      setName('');
      setError('');
    } else {
      setError(result.error);
    }
    
    setLoading(false);
  };

  return (
    <div className="card">
      <h3>👤 Create New User</h3>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Enter unique user name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={loading}
        />
        {error && <div className="error-message">{error}</div>}
        <button type="submit" disabled={loading}>
          {loading ? 'Creating...' : 'Create User'}
        </button>
      </form>
    </div>
  );
}

export default CreateUser;