// routes/materialRoutes.js
const express    = require('express');
const router     = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');
const { uploadMaterial } = require('../middleware/uploadMiddleware');
const ctrl = require('../controllers/materialController');

// GET    /api/v1/materials/:courseId            — get all materials
router.get('/:courseId',            verifyToken, ctrl.getMaterials);

// POST   /api/v1/materials/:courseId/upload     — upload file
router.post('/:courseId/upload',    verifyToken, uploadMaterial, ctrl.uploadMaterial);

// GET    /api/v1/materials/download/:materialId — download file
router.get('/download/:materialId', verifyToken, ctrl.downloadMaterial);

// DELETE /api/v1/materials/:materialId          — delete file
router.delete('/:materialId',       verifyToken, ctrl.deleteMaterial);

module.exports = router;
