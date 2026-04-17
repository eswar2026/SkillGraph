const errorHandler = (err, req, res, next) => {
  console.error('Error:', err.message);
  
  if (err.code === 'ECONNREFUSED') {
    return res.status(500).json({ 
      error: 'Database connection failed. Is Neo4j running?' 
    });
  }
  
  if (err.message.includes('Neo.ClientError')) {
    return res.status(400).json({ 
      error: 'Database query error: ' + err.message 
    });
  }
  
  res.status(500).json({ 
    error: err.message || 'Internal server error' 
  });
};

module.exports = errorHandler;