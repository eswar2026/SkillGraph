const { getDriver } = require('../config/neo4j');

const createUser = async (req, res) => {
  const { name } = req.body;
  const organization = req.organization; // Get from login token
  
  if (!name || name.trim() === '') {
    return res.status(400).json({ success: false, error: 'Name is required' });
  }
  
  if (!organization) {
    return res.status(401).json({ success: false, error: 'Organization not found. Please login again.' });
  }
  
  const session = getDriver().session();
  
  try {
    // Check for existing user in SAME organization
    const checkResult = await session.run(
      'MATCH (u:User {name: $name, organization: $organization}) RETURN u',
      { name: name.trim(), organization }
    );
    
    if (checkResult.records.length > 0) {
      return res.status(400).json({
        success: false,
        error: `User "${name}" already exists in your organization!`
      });
    }
    
    // Create new user with organization
    const result = await session.run(
      'CREATE (u:User {id: randomUUID(), name: $name, organization: $organization}) RETURN u.id as id, u.name as name',
      { name: name.trim(), organization }
    );
    
    res.json({ 
      success: true, 
      user: { 
        id: result.records[0].get('id'), 
        name: result.records[0].get('name') 
      } 
    });
  } catch (error) {
    console.error('Create error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
};

const getUsers = async (req, res) => {
  const organization = req.organization;
  
  if (!organization) {
    return res.status(401).json({ error: 'Organization not found. Please login again.' });
  }
  
  const session = getDriver().session();
  try {
    // Get ONLY users from THIS organization
    const result = await session.run(
      'MATCH (u:User {organization: $organization}) RETURN u.id as id, u.name as name ORDER BY u.name',
      { organization }
    );
    const users = result.records.map(r => ({ 
      id: r.get('id'), 
      name: r.get('name') 
    }));
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
};

module.exports = { createUser, getUsers };