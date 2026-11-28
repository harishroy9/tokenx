require('dotenv').config();

const app = require('./src/app');
const { testConnection } = require('./src/config/db');

const PORT = process.env.PORT || 3000;

// Start the server
async function startServer() {
  // First test the database connection
  await testConnection();

  app.listen(PORT, () => {
    console.log(`?? TokenX server running on http://localhost:${PORT}`);
    console.log(`?? Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

startServer();
