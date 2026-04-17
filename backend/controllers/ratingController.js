const { getDriver } = require('../config/neo4j');

const submitSkillRating = async (req, res) => {
  const { fromUserId, toUserId, skillName, rating, comment } = req.body;
  const organization = req.organization;
  
  // Validate inputs
  if (!fromUserId || !toUserId || !skillName) {
    return res.status(400).json({ success: false, error: 'Missing required fields' });
  }
  
  if (fromUserId === toUserId) {
    return res.status(400).json({ success: false, error: 'Cannot rate yourself' });
  }
  
  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ success: false, error: 'Rating must be between 1 and 5' });
  }
  
  if (!organization) {
    return res.status(401).json({ error: 'Organization not found. Please login again.' });
  }
  
  const session = getDriver().session();
  try {
    // Check if BOTH users belong to the SAME organization
    const usersCheck = await session.run(
      'MATCH (u1:User {id: $fromUserId, organization: $organization}), (u2:User {id: $toUserId, organization: $organization}) RETURN u1, u2',
      { fromUserId, toUserId, organization }
    );
    
    if (usersCheck.records.length === 0) {
      return res.status(403).json({ 
        success: false, 
        error: 'Cannot rate users from different organizations' 
      });
    }
    
    // Check if target user has the skill
    const skillCheck = await session.run(
      'MATCH (u:User {id: $toUserId})-[:HAS_SKILL]->(s:Skill {name: $skillName}) RETURN s',
      { toUserId, skillName }
    );
    
    if (skillCheck.records.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: `User does not have skill: ${skillName}` 
      });
    }

    // Check if rating already exists from this user for this skill and target user
    const existingRating = await session.run(
      `MATCH (from:User {id: $fromUserId})-[r:RATED_SKILL]->(s:Skill {name: $skillName})
       WHERE r.toUserId = $toUserId
       RETURN r`,
      { fromUserId, toUserId, skillName }
    );
    
    if (existingRating.records.length > 0) {
      return res.status(400).json({ 
        success: false, 
        error: `You have already rated "${skillName}" for this user` 
      });
    }
    
    // Create rating
    await session.run(
      `MATCH (from:User {id: $fromUserId}) 
       MATCH (s:Skill {name: $skillName})
       CREATE (from)-[:RATED_SKILL {score: $rating, comment: $comment, toUserId: $toUserId, ratedAt: datetime()}]->(s)`,
      { fromUserId, toUserId, skillName, rating: parseInt(rating), comment: comment || '' }
    );
    
    
    res.json({ success: true, message: `Rated ${skillName}: ${rating}⭐` });
    
  } catch (error) {
    console.error('Rating error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
};

module.exports = { submitSkillRating };