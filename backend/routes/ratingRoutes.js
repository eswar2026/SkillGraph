const express = require('express');
const router = express.Router();
const { submitSkillRating } = require('../controllers/ratingController');

router.post('/', submitSkillRating);

module.exports = router;