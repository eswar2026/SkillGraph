import React, { useState } from 'react';
import SearchableUserSelect from './SearchableUserSelect';

function AddSkill({ users, onSkillAdded }) {
  const [selectedUser, setSelectedUser] = useState('');
  const [skillName, setSkillName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!selectedUser) {
      setError('Please select a user');
      return;
    }
    if (!skillName.trim()) {
      setError('Please enter a skill name');
      return;
    }
    
    setLoading(true);
    setError('');
    setSuccess('');
    
    const result = await onSkillAdded(selectedUser, skillName.trim());
    
    if (result.success) {
      setSuccess(`✅ Added "${skillName}" successfully!`);
      setSkillName('');
      setTimeout(() => setSuccess(''), 3000);
    } else {
      setError(result.error);
    }
    
    setLoading(false);
  };

  return (
    <div className="card">
      <h3>⚡ Add Skill to User</h3>
      <form onSubmit={handleSubmit}>
        <SearchableUserSelect
          users={users}
          value={selectedUser}
          onChange={setSelectedUser}
          placeholder="Select User"
          disabled={loading}
        />
        <input
          type="text"
          placeholder="Skill name (e.g., React, Python)"
          value={skillName}
          onChange={(e) => setSkillName(e.target.value)}
          disabled={loading}
        />
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}
        <button type="submit" disabled={loading}>
          {loading ? 'Adding...' : 'Add Skill'}
        </button>
      </form>
    </div>
  );
}

export default AddSkill;