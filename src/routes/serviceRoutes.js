const express = require('express');
const router = express.Router();
const { getAllServices, getServiceById } = require('../controllers/serviceController');
const { authenticate } = require('../middleware/authMiddleware');

// Both customers and staff can view services, so just authenticate (no role restriction)

// GET /api/services
router.get('/', authenticate, getAllServices);

// GET /api/services/:id
router.get('/:id', authenticate, getServiceById);

module.exports = router;
