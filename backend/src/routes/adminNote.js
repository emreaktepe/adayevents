const express = require('express');
const router = express.Router();
const adminNoteController = require('../controllers/adminNoteController');
const { authMiddleware } = require('../middleware/auth');

// All routes require authentication and admin role
router.use(authMiddleware);

router.get('/', adminNoteController.getAllAdminNotes);
router.get('/:id', adminNoteController.getAdminNoteById);
router.get('/alumni/:alumniId', adminNoteController.getAdminNotesByAlumniId);
router.post('/', adminNoteController.createAdminNote);
router.put('/:id', adminNoteController.updateAdminNote);
router.delete('/:id', adminNoteController.deleteAdminNote);

module.exports = router; 