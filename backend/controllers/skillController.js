const { getDriver } = require('../config/neo4j');

const addSkill = async (req, res) => {
  const { userId } = req.params;
  const { skillName } = req.body;
  const organization = req.organization; // Get from login token
  
  if (!userId) {
    return res.status(400).json({ success: false, error: 'User ID is required' });
  }
  
  if (!skillName || skillName.trim() === '') {
    return res.status(400).json({ success: false, error: 'Skill name is required' });
  }
  
  if (!organization) {
    return res.status(401).json({ error: 'Organization not found. Please login again.' });
  }
  
  const session = getDriver().session();
  try {
    // Check if user belongs to THIS organization
    const userCheck = await session.run(
      'MATCH (u:User {id: $userId, organization: $organization}) RETURN u',
      { userId, organization }
    );
    
    if (userCheck.records.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found in your organization' });
    }
    
    // Check if user already has this skill
    const skillCheck = await session.run(
      'MATCH (u:User {id: $userId})-[:HAS_SKILL]->(s:Skill {name: $skillName}) RETURN s',
      { userId, skillName: skillName.trim() }
    );
    
    if (skillCheck.records.length > 0) {
      return res.status(400).json({ success: false, error: `User already has skill: ${skillName}` });
    }
    
    // Add skill
    await session.run(
      'MATCH (u:User {id: $userId}) MERGE (s:Skill {name: $skillName}) CREATE (u)-[:HAS_SKILL]->(s)',
      { userId, skillName: skillName.trim() }
    );
    
    res.json({ success: true, message: `Added skill: ${skillName}` });
  } catch (error) {
    console.error('Add skill error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
};

// GET USER SKILLS (FOR RATINGS)
const getUserSkills = async (req, res) => {
  const { userId } = req.params;
  const organization = req.organization;
  
  if (!userId) {
    return res.status(400).json({ error: 'User ID is required' });
  }
  
  if (!organization) {
    return res.status(401).json({ error: 'Organization not found. Please login again.' });
  }
  
  const session = getDriver().session();
  try {
    // Verify user belongs to THIS organization
    const userCheck = await session.run(
      'MATCH (u:User {id: $userId, organization: $organization}) RETURN u',
      { userId, organization }
    );
    
    if (userCheck.records.length === 0) {
      return res.status(404).json({ error: 'User not found in your organization' });
    }
    
    const result = await session.run(
      'MATCH (u:User {id: $userId})-[:HAS_SKILL]->(s:Skill) RETURN DISTINCT s.name as skill ORDER BY s.name',
      { userId }
    );
    const skills = result.records.map(r => r.get('skill'));
    res.json({ skills });
  } catch (error) {
    console.error('Get skills error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
};

module.exports = { addSkill, getUserSkills };