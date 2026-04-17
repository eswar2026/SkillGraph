const express = require('express');
const router = express.Router();
const { getSession } = require('../config/neo4j');

// POST /user - Create a user by name
router.post('/user', async (req, res, next) => {
  try {
    const { name } = req.body;
    
    if (!name || name.trim() === '') {
      return res.status(400).json({ error: 'User name is required' });
    }
    
    const session = getSession();
    
    await session.run(
      'CREATE (u:User {name: $name})',
      { name: name.trim() }
    );
    
    res.json({ message: 'User created' });
  } catch (error) {
    next(error);
  }
});

// POST /skill - Create a skill
router.post('/skill', async (req, res, next) => {
  try {
    const { skill } = req.body;
    
    if (!skill || skill.trim() === '') {
      return res.status(400).json({ error: 'Skill name is required' });
    }
    
    const session = getSession();
    
    await session.run(
      'CREATE (s:Skill {name: $skill})',
      { skill: skill.trim() }
    );
    
    res.json({ message: 'Skill created' });
  } catch (error) {
    next(error);
  }
});

// POST /assign-skill - Assign a skill to a user
router.post('/assign-skill', async (req, res, next) => {
  try {
    const { username, skill } = req.body;
    
    if (!username || !skill) {
      return res.status(400).json({ error: 'Username and skill are required' });
    }
    
    const session = getSession();
    
    await session.run(
      `
      MATCH (u:User {name: $username})
      MATCH (s:Skill {name: $skill})
      CREATE (u)-[:HAS_SKILL]->(s)
      `,
      { username: username.trim(), skill: skill.trim() }
    );
    
    res.json({ message: 'Skill assigned' });
  } catch (error) {
    next(error);
  }
});

// POST /review - Add a review/rating
router.post('/review', async (req, res, next) => {
  try {
    const { from, to, score } = req.body;
    
    if (!from || !to || score === undefined) {
      return res.status(400).json({ error: 'From, to, and score are required' });
    }
    
    const session = getSession();
    
    await session.run(
      `
      MATCH (a:User {name: $from})
      MATCH (b:User {name: $to})
      CREATE (a)-[:RATED {score: $score}]->(b)
      `,
      { from: from.trim(), to: to.trim(), score: Number(score) }
    );
    
    res.json({ message: 'Review added' });
  } catch (error) {
    next(error);
  }
});

// GET /graph - Get graph data
router.get('/graph', async (req, res, next) => {
  try {
    const session = getSession();
    
    const result = await session.run(`
      MATCH (n)-[r]->(m)
      RETURN n, r, m
    `);
    
    const nodes = {};
    const links = [];
    
    result.records.forEach((record) => {
      const sourceNode = record.get('n');
      const targetNode = record.get('m');
      const relation = record.get('r');
      
      const sourceId = sourceNode.identity.toString();
      const targetId = targetNode.identity.toString();
      
      nodes[sourceId] = {
        id: sourceId,
        name: sourceNode.properties.name,
        label: sourceNode.labels[0],
      };
      
      nodes[targetId] = {
        id: targetId,
        name: targetNode.properties.name,
        label: targetNode.labels[0],
      };
      
      links.push({
        source: sourceId,
        target: targetId,
        type: relation.type,
      });
    });
    
    res.json({
      nodes: Object.values(nodes),
      links,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
