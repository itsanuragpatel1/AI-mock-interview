const express = require('express');
const { streamTTS } = require('../services/deepgramTTS');

const router = express.Router();

// POST /api/tts/stream
// Body: { text: string, voice?: string }
router.post('/stream', async (req, res) => {
  try {
    const { text, voice } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Text is required' });
    }

    // Set headers for audio streaming
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Transfer-Encoding', 'chunked');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('X-Accel-Buffering', 'no');

    await streamTTS(text, voice || 'aura-asteria-en', res);
  } catch (err) {
    console.error('[TTS Stream Error]', err);
    if (!res.headersSent) {
      res.status(500).json({ error: err.message || 'TTS failed' });
    }
  }
});

module.exports = router;
