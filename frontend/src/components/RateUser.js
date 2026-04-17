import React, { useState, useEffect } from 'react';
import { getUserSkills } from '../services/api';
import SearchableUserSelect from './SearchableUserSelect';

function RateUser({ users, onSkillRatingSubmitted }) {
  const [ratingFrom, setRatingFrom] = useState('');
  const [ratingTo, setRatingTo] = useState('');
  const [skills, setSkills] = useState([]);
  const [selectedSkill, setSelectedSkill] = useState('');
  const [ratingScore, setRatingScore] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingSkills, setLoadingSkills] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Load skills when ratingTo changes
  useEffect(() => {
    if (ratingTo) {
      fetchUserSkills(ratingTo);
    } else {
      setSkills([]);
      setSelectedSkill('');
    }
  }, [ratingTo]);

  const fetchUserSkills = async (userId) => {
    setLoadingSkills(true);
    setError('');
    
    try {
      const result = await getUserSkills(userId);

      if (result.success) {
        const userSkills = [...new Set(result.skills || [])];
        setSkills(userSkills);
        if (userSkills.length === 0) {
          setError('This user has no skills. Add skills first!');
        }
      } else {
        setError(result.error || 'Failed to load skills');
        setSkills([]);
      }
    } catch (err) {
      console.error('Error loading skills:', err);
      setError('Cannot connect to server');
      setSkills([]);
    }
    setLoadingSkills(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!ratingFrom) {
      setError('Please select "From" user');
      return;
    }
    
    if (!ratingTo) {
      setError('Please select "To" user');
      return;
    }
    
    if (ratingFrom === ratingTo) {
      setError('Cannot rate yourself');
      return;
    }
    
    if (!selectedSkill) {
      setError('Please select a skill to rate');
      return;
    }
    
    setLoading(true);
    setError('');
    setSuccess('');
    
    const result = await onSkillRatingSubmitted(ratingFrom, ratingTo, selectedSkill, ratingScore, ratingComment);
    
    if (result.success) {
      setSuccess(`⭐ ${ratingScore} stars for "${selectedSkill}" submitted!`);
      setRatingComment('');
      setSelectedSkill('');
      setTimeout(() => setSuccess(''), 3000);
    } else {
      setError(result.error);
    }
    
    setLoading(false);
  };

  return (
    <div className="card">
      <h3>⭐ Rate a Specific Skill</h3>
      <form onSubmit={handleSubmit}>
        <SearchableUserSelect
          users={users}
          value={ratingFrom}
          onChange={setRatingFrom}
          placeholder="From (You)"
          disabled={loading}
        />

        <SearchableUserSelect
          users={users}
          value={ratingTo}
          onChange={(userId) => {
            setRatingTo(userId);
            setSelectedSkill('');
            setError('');
          }}
          placeholder="To (Target User)"
          disabled={loading}
        />
        
        {ratingTo && (
          <div>
            {loadingSkills ? (
              <div className="info-message">Loading skills...</div>
            ) : skills.length > 0 ? (
              <select 
                onChange={(e) => setSelectedSkill(e.target.value)} 
                value={selectedSkill}
                disabled={loading}
              >
                <option value="">Select Skill to Rate</option>
                {skills.map((skill, index) => (
                  <option key={`${skill}-${index}`} value={skill}>{skill}</option>
                ))}
              </select>
            ) : (
              <div className="error-message">
                ⚠️ This user has no skills. Add skills first!
              </div>
            )}
          </div>
        )}
        
        <input
          type="number"
          min="1"
          max="5"
          value={ratingScore}
          onChange={(e) => setRatingScore(e.target.value)}
          placeholder="Rating (1-5)"
          disabled={loading}
        />
        
        <input
          type="text"
          placeholder="Comment (optional)"
          value={ratingComment}
          onChange={(e) => setRatingComment(e.target.value)}
          disabled={loading}
        />
        
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}
        
        <button type="submit" disabled={loading || !selectedSkill || skills.length === 0}>
          {loading ? 'Submitting...' : '⭐ Submit Skill Rating'}
        </button>
      </form>
      
      <style>{`
        .info-message {
          background: #d1ecf1;
          color: #0c5460;
          padding: 10px;
          border-radius: 5px;
          margin: 10px 0;
          text-align: center;
        }
      `}</style>
    </div>
  );
}

export default RateUser;