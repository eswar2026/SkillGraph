const express = require('express');
const cors = require('cors');
const { connectDB, closeDB } = require('./config/neo4j');
require('dotenv').config();

// Import routes
const userRoutes = require('./routes/userRoutes');
const skillRoutes = require('./routes/skillRoutes');
const ratingRoutes = require('./routes/ratingRoutes');
const graphRoutes = require('./routes/graphRoutes');
const authController = require('./controllers/authController');
const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json());


// Add these routes BEFORE your protected routes (after app.use(cors()))
app.post('/api/register', authController.register);
app.post('/api/login', authController.login);
// Routes
app.use('/api/users', authController.verifyToken, userRoutes);
app.use('/api/users', authController.verifyToken, skillRoutes);
app.use('/api/ratings', authController.verifyToken, ratingRoutes);
app.use('/api/graph', authController.verifyToken, graphRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server running' });
});

// Start server
const start = async () => {
  const connected = await connectDB();
  if (connected) {
    app.listen(PORT, () => {
      console.log(`\n🚀 Server on http://localhost:${PORT}`);
      console.log(`📊 Health: http://localhost:${PORT}/api/health`);
      console.log(`👥 Users: http://localhost:${PORT}/api/users`);
      console.log(`📈 Graph: http://localhost:${PORT}/api/graph\n`);
    });
  } else {
    console.log('Failed to connect to Neo4j');
  }
};

start();

// Graceful shutdown
process.on('SIGINT', async () => {
  await closeDB();
  process.exit();
});