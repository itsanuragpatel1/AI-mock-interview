const express = require('express');
const multer = require('multer');
const path = require('path');
const { parseResume } = require('../services/resumeParser');

const router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.pdf' || ext === '.docx' || ext === '.doc') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and DOCX files are allowed'));
    }
  },
});

// POST /api/resume/parse
router.post('/parse', upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { buffer, originalname, mimetype } = req.file;
    const ext = path.extname(originalname).toLowerCase();

    const parsedData = await parseResume(buffer, ext);

    res.json({
      success: true,
      data: parsedData,
    });
  } catch (err) {
    console.error('[Resume Parse Error]', err);
    res.status(500).json({ error: err.message || 'Failed to parse resume' });
  }
});

module.exports = router;
