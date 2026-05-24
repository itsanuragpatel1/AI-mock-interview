const express = require('express');
const { generatePDFReport } = require('../utils/reportGenerator');

const router = express.Router();

// POST /api/report/pdf
router.post('/pdf', async (req, res) => {
  try {
    const { report } = req.body;

    if (!report) {
      return res.status(400).json({ error: 'Report data is required' });
    }

    const pdfBuffer = await generatePDFReport(report);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="mockint-report-${Date.now()}.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);
  } catch (err) {
    console.error('[PDF Report Error]', err);
    res.status(500).json({ error: err.message || 'Failed to generate PDF' });
  }
});

module.exports = router;
