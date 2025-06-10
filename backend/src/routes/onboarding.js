const express = require('express');
const router = express.Router();
const onboardingController = require('../controllers/onboardingController');
const profileCompletionController = require('../controllers/profileCompletionController');
const { authMiddleware } = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

// Simplified Onboarding routes (single form)
router.post('/complete', onboardingController.completeOnboarding);
router.get('/status', onboardingController.checkOnboardingStatus);
router.put('/profile', onboardingController.updateProfile);
router.post('/validate-reference', onboardingController.validateMemberReference);

// Profile Completion routes (post-approval)
router.get('/completion/steps', profileCompletionController.getAvailableSteps);
router.post('/completion/step/:stepId', profileCompletionController.completeStep);
router.put('/completion/step/:stepId/data', profileCompletionController.updateProfileData);
router.get('/completion/stats', profileCompletionController.getCompletionStats);

module.exports = router; 