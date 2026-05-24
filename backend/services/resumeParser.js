const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const { extractResumeStructure } = require('./groq');

/**
 * Parse resume buffer based on file extension
 * Returns structured resume data via LLM extraction
 */
async function parseResume(buffer, ext) {
  let rawText = '';

  if (ext === '.pdf') {
    const data = await pdfParse(buffer);
    rawText = data.text;
  } else if (ext === '.docx' || ext === '.doc') {
    const result = await mammoth.extractRawText({ buffer });
    rawText = result.value;
  } else {
    throw new Error('Unsupported file format');
  }

  if (!rawText || rawText.trim().length < 50) {
    throw new Error('Could not extract meaningful text from the resume');
  }

  // Use LLM to extract structured data
  const structured = await extractResumeStructure(rawText);

  return {
    rawText,
    ...structured,
  };
}

module.exports = { parseResume };
