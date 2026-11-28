const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authMiddleware');
const { staffOnly } = require('../middleware/roleMiddleware');
const {
  viewQueue,
  callNextToken,
  markServing,
  completeToken,
  skipToken
} = require('../controllers/staffController');

// All staff routes require authentication AND the STAFF role
// We apply both middlewares: authenticate checks JWT, staffOnly checks role

// GET /api/staff/queue - view all waiting tokens
router.get('/queue', authenticate, staffOnly, viewQueue);

// POST /api/staff/tokens/next - call the next token
router.post('/tokens/next', authenticate, staffOnly, callNextToken);

// PUT /api/staff/tokens/:id/serving - mark token as serving
router.put('/tokens/:id/serving', authenticate, staffOnly, markServing);

// PUT /api/staff/tokens/:id/complete - mark token as completed
router.put('/tokens/:id/complete', authenticate, staffOnly, completeToken);

// PUT /api/staff/tokens/:id/skip - skip a token
router.put('/tokens/:id/skip', authenticate, staffOnly, skipToken);

module.exports = router;
