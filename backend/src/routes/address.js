const express = require('express');
const router = express.Router();
const addressController = require('../controllers/addressController');
const { authMiddleware } = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

router.get('/', addressController.getAllAddresses);
router.get('/:id', addressController.getAddressById);
router.get('/alumni/:alumniId', addressController.getAddressesByAlumniId);
router.post('/', addressController.createAddress);
router.put('/:id', addressController.updateAddress);
router.delete('/:id', addressController.deleteAddress);
router.put('/:id/primary', addressController.setPrimaryAddress);

module.exports = router; 