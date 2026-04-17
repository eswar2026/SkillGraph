const neo4j = require('neo4j-driver');
require('dotenv').config();

let driver;

const connectDB = async () => {
  try {
    driver = neo4j.driver(
      process.env.NEO4J_URI,
      neo4j.auth.basic(process.env.NEO4J_USER, process.env.NEO4J_PASSWORD)
    );
    const session = driver.session();
    await session.run('RETURN 1');
    await session.close();
    console.log('✅ Neo4j Connected');
    return true;
  } catch (error) {
    console.error('❌ Neo4j Failed:', error.message);
    return false;
  }
};

const getDriver = () => {
  if (!driver) throw new Error('Database not connected');
  return driver;
};

const closeDB = async () => {
  if (driver) await driver.close();
};

module.exports = { connectDB, getDriver, closeDB };