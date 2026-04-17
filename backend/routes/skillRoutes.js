const express = require('express');
const router = express.Router();
const { addSkill, getUserSkills } = require('../controllers/skillController');

router.post('/:userId/skills', addSkill);
router.get('/:userId/skills', getUserSkills);

module.exports = router;