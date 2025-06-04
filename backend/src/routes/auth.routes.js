const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const onboardingController = require('../controllers/onboardingController');
const { authMiddleware } = require('../middleware/auth');
const { registerValidation, onboardingValidation, validate } = require('../utils/validation');

// Auth routes
router.post('/register', registerValidation, validate, authController.register);
router.post('/login', authController.login);
router.get('/verify-email/:token', authController.verifyEmail);
router.get('/me', authMiddleware, authController.getMe);

// Onboarding routes (korumalı)
router.post('/onboarding/complete', 
  authMiddleware, 
  onboardingValidation, 
  validate, 
  onboardingController.completeProfile
);

router.get('/onboarding/status', 
  authMiddleware, 
  onboardingController.checkOnboardingStatus
);

router.put('/onboarding/update', 
  authMiddleware, 
  onboardingValidation, 
  validate, 
  onboardingController.updateProfile
);

module.exports = router; 