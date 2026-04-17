const { getDriver } = require('../config/neo4j');

// Sign Up - Register new organization
const register = async (req, res) => {
  const { orgName, orgId, password, email, industry } = req.body;
  
  if (!orgName || !orgId || !password) {
    return res.status(400).json({ error: 'Organization Name, ID, and Password are required' });
  }
  
  const session = getDriver().session();
  
  try {
    // Check if organization already exists
    const checkResult = await session.run(
      'MATCH (o:Organization {orgId: $orgId}) RETURN o',
      { orgId: orgId.toLowerCase() }
    );
    
    if (checkResult.records.length > 0) {
      return res.status(400).json({ error: 'Organization ID already taken' });
    }
    
    // CREATE organization node in database
    await session.run(
      `CREATE (o:Organization {
        orgId: $orgId,
        orgName: $orgName,
        password: $password,
        email: $email,
        industry: $industry,
        createdAt: datetime()
      })`,
      { 
        orgId: orgId.toLowerCase(), 
        orgName: orgName, 
        password: password,
        email: email || '',
        industry: industry || ''
      }
    );
    
    res.json({ 
      success: true, 
      message: 'Registration successful! You can now login.',
      organization: { id: orgId, name: orgName }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
};

// Login - Existing organization
const login = async (req, res) => {
  const { orgId, password } = req.body;
  
  if (!orgId || !password) {
    return res.status(400).json({ error: 'Organization ID and password required' });
  }
  
  const session = getDriver().session();
  
  try {
    // FIND organization in database
    const result = await session.run(
      'MATCH (o:Organization {orgId: $orgId}) RETURN o.orgName as name, o.password as password',
      { orgId: orgId.toLowerCase() }
    );
    
    if (result.records.length === 0) {
      return res.status(401).json({ error: 'Organization not found. Please sign up first.' });
    }
    
    const storedPassword = result.records[0].get('password');
    
    if (storedPassword !== password) {
      return res.status(401).json({ error: 'Invalid password' });
    }
    
    const token = Buffer.from(`${orgId}:${Date.now()}`).toString('base64');
    
    res.json({
      success: true,
      token: token,
      organization: { 
        id: orgId, 
        name: result.records[0].get('name') 
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
};

// User Login (for employees/students)
const userLogin = async (req, res) => {
  const { name, password, organization } = req.body;
  
  const session = getDriver().session();
  try {
    const result = await session.run(
      'MATCH (u:User {name: $name, password: $password, organization: $organization}) RETURN u.id as id, u.name as name',
      { name, password, organization }
    );
    
    if (result.records.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const token = Buffer.from(`${result.records[0].get('id')}:${Date.now()}`).toString('base64');
    
    res.json({
      success: true,
      token: token,
      user: {
        id: result.records[0].get('id'),
        name: result.records[0].get('name')
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
};

const verifyToken = (req, res, next) => {
  const token = req.headers['authorization'];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  
  try {
    const decoded = Buffer.from(token, 'base64').toString();
    const [orgId] = decoded.split(':');
    req.organization = orgId;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

module.exports = { register, login, userLogin, verifyToken };