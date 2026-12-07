const express = require('express');
const { verifyToken, isAdmin } = require('../middleware/auth');
const {
  createOpportunity,
  getAllOpportunities,
  getOpportunityById,
  updateOpportunity,
  updateOpportunityStatus,
  deleteOpportunity,
} = require('../controllers/opportunityController');

const router = express.Router();

// Every route below needs a valid JWT and the admin role.
router.use(verifyToken, isAdmin);

router.route('/').post(createOpportunity).get(getAllOpportunities);
router.patch('/:id/status', updateOpportunityStatus);
router.route('/:id').get(getOpportunityById).put(updateOpportunity).delete(deleteOpportunity);

module.exports = router;
