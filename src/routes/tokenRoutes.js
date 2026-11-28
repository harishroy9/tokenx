const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authMiddleware');
const { customerOnly } = require('../middleware/roleMiddleware');
const { createTokenValidation } = require('../validators/validators');
const {
  createToken,
  getMyTokens,
  getTokenById,
  cancelToken,
  getWaitingTime
} = require('../controllers/tokenController');

// All token routes require authentication
// Customer-only routes also use customerOnly middleware

// IMPORTANT: The route /my must be defined BEFORE /:id
// Otherwise Express will match "my" as an :id parameter
router.get('/my', authenticate, customerOnly, getMyTokens);

// POST /api/tokens - create a new token
router.post('/', authenticate, customerOnly, createTokenValidation, createToken);

// GET /api/tokens/:id - get a token by ID
router.get('/:id', authenticate, customerOnly, getTokenById);

// POST /api/tokens/:id/cancel - cancel a token
router.post('/:id/cancel', authenticate, customerOnly, cancelToken);

// GET /api/tokens/:id/waiting-time - get estimated waiting time
router.get('/:id/waiting-time', authenticate, customerOnly, getWaitingTime);

module.exports = router;
