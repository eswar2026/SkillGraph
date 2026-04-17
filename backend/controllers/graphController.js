const { getDriver } = require('../config/neo4j');

const getGraphData = async (req, res) => {
  const organization = req.organization; // Get from login token
  
  if (!organization) {
    return res.status(401).json({ error: 'Organization not found. Please login again.' });
  }
  
  const session = getDriver().session();
  try {
    // Get users from THIS organization only
    const usersResult = await session.run(
      'MATCH (u:User {organization: $organization}) RETURN u.id as id, u.name as name',
      { organization }
    );
    const users = usersResult.records.map(r => ({
      id: r.get('id'),
      name: r.get('name'),
      type: 'user'
    }));
    
    // Get skills from THIS organization's users only
    const skillsResult = await session.run(
      `MATCH (u:User {organization: $organization})-[:HAS_SKILL]->(s:Skill) 
       RETURN DISTINCT s.name as name`,
      { organization }
    );
    const skills = skillsResult.records.map(r => ({
      id: r.get('name'),
      name: r.get('name'),
      type: 'skill'
    }));
    
    // Get HAS_SKILL relationships within THIS organization only
    const skillEdges = await session.run(`
      MATCH (u:User {organization: $organization})-[:HAS_SKILL]->(s:Skill)
      RETURN u.id as source, s.name as target
    `, { organization });
    
    // Get RATED_SKILL relationships within THIS organization only
    const ratingEdges = await session.run(`
      MATCH (from:User {organization: $organization})-[r:RATED_SKILL]->(s:Skill)
      RETURN from.id as source, s.name as target, r.score as score, r.comment as comment, r.toUserId as toUserId
    `, { organization });
    
    const nodes = [...users, ...skills];
    const edges = [];
    
    skillEdges.records.forEach(r => {
      edges.push({ 
        source: r.get('source'), 
        target: r.get('target'), 
        type: 'HAS_SKILL', 
        score: null 
      });
    });
    
    ratingEdges.records.forEach(r => {
      edges.push({ 
        source: r.get('source'), 
        target: r.get('target'), 
        type: 'RATED_SKILL', 
        score: r.get('score'),
        skillName: r.get('target'),
        comment: r.get('comment'),
        toUserId: r.get('toUserId')
      });
    });
    
    // Calculate skill averages (only for this organization)
    const skillRatingsMap = {};
    ratingEdges.records.forEach(r => {
      const skillName = r.get('target');
      const score = r.get('score');
      if (!skillRatingsMap[skillName]) {
        skillRatingsMap[skillName] = { total: 0, count: 0 };
      }
      skillRatingsMap[skillName].total += score;
      skillRatingsMap[skillName].count += 1;
    });
    
    Object.keys(skillRatingsMap).forEach(skill => {
      skillRatingsMap[skill].average = (skillRatingsMap[skill].total / skillRatingsMap[skill].count).toFixed(1);
    });
    
    res.json({ nodes, edges, skillRatingsMap });
  } catch (error) {
    console.error('Graph error:', error);
    res.json({ nodes: [], edges: [], skillRatingsMap: {} });
  } finally {
    await session.close();
  }
};

const resetDatabase = async (req, res) => {
  const organization = req.organization;

  if (!organization) {
    return res.status(401).json({ error: 'Organization not found. Please login again.' });
  }

  const session = getDriver().session();
  try {
    // Remove only users and their relationships for the logged-in organization.
    await session.run(
      `MATCH (u:User {organization: $organization})
       OPTIONAL MATCH (u)-[r]-()
       DELETE r, u`,
      { organization }
    );

    // Clean up skills that are no longer linked to any user.
    await session.run(
      'MATCH (s:Skill) WHERE NOT (s)<-[:HAS_SKILL]-(:User) DETACH DELETE s'
    );

    res.json({ success: true, message: 'Organization data reset' });
  } catch (error) {
    console.error('Reset error:', error);
    res.status(500).json({ error: error.message });
  } finally {
    await session.close();
  }
};

module.exports = { getGraphData, resetDatabase };