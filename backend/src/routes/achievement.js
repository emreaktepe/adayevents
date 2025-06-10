const express = require('express');
const router = express.Router();
const achievementController = require('../controllers/achievementController');
const { authMiddleware } = require('../middleware/auth');

// Public routes
router.get('/', achievementController.getAllAchievements);
router.get('/featured', achievementController.getFeaturedAchievements);
router.get('/:id', achievementController.getAchievementById);
router.get('/alumni/:alumniId', achievementController.getAchievementsByAlumniId);

// Protected routes
router.use(authMiddleware);

router.post('/', achievementController.createAchievement);
router.put('/:id', achievementController.updateAchievement);
router.delete('/:id', achievementController.deleteAchievement);

// Admin only routes
router.put('/:id/verification', achievementController.updateVerificationStatus);

module.exports = router; 