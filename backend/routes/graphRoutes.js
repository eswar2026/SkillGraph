const express = require('express');
const router = express.Router();
const { getGraphData, resetDatabase } = require('../controllers/graphController');

router.get('/', getGraphData);
router.delete('/reset', resetDatabase);

module.exports = router;