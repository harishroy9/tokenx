const express = require('express');
const path = require('path');
require('dotenv').config();

const { errorMiddleware } = require('./middleware/errorMiddleware');

// Import all routes
const authRoutes    = require('./routes/authRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const tokenRoutes   = require('./routes/tokenRoutes');
const staffRoutes   = require('./routes/staffRoutes');

const app = express();

// Parse incoming JSON requests
app.use(express.json());

// Serve static frontend files from the /public folder
app.use(express.static(path.join(__dirname, '..', 'public')));

// Mount all API route groups
app.use('/api/auth',     authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/tokens',   tokenRoutes);
app.use('/api/staff',    staffRoutes);

// Centralized error handling middleware (must be last)
app.use(errorMiddleware);

module.exports = app;
