const puppeteer = require('puppeteer');

/**
 * Generate a professional PDF report using Puppeteer
 */
async function generatePDFReport(report) {
  const html = buildReportHTML(report);

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });

    const pdfBuffer = await page.pdf({
      format: 'A4',
      margin: { top: '20mm', bottom: '20mm', left: '15mm', right: '15mm' },
      printBackground: true,
    });

    return pdfBuffer;
  } finally {
    await browser.close();
  }
}

function buildReportHTML(report) {
  const { overallScore, breakdown, evaluatedAnswers, meta } = report;
  const scoreColor = overallScore >= 75 ? '#10b981' : overallScore >= 50 ? '#f59e0b' : '#ef4444';

  const questionsHTML = (evaluatedAnswers || []).map((item, i) => `
    <div class="question-block">
      <div class="q-header">Q${i + 1}: ${escapeHtml(item.question)}</div>
      <div class="answer-section">
        <div class="label">Your Answer</div>
        <div class="answer-text">${item.skipped ? '<em>Skipped</em>' : escapeHtml(item.userAnswer || 'No answer recorded')}</div>
      </div>
      <div class="eval-grid">
        <div class="eval-item">
          <div class="label">Score</div>
          <div class="score-badge" style="background:${item.score >= 7 ? '#10b981' : item.score >= 4 ? '#f59e0b' : '#ef4444'}">${item.score || 0}/10</div>
        </div>
        <div class="eval-item wide">
          <div class="label">Feedback</div>
          <div>${escapeHtml(item.feedback || '')}</div>
        </div>
      </div>
      <div class="ideal-section">
        <div class="label">💡 Strong Answer Would Cover</div>
        <div>${escapeHtml(item.idealAnswer || '')}</div>
      </div>
      <div class="tip-section">
        <div class="label">🚀 Improvement Tip</div>
        <div>${escapeHtml(item.improvementTip || '')}</div>
      </div>
    </div>
  `).join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; background: #fff; }
  .header { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 30px; text-align: center; }
  .header h1 { font-size: 28px; margin-bottom: 6px; }
  .header p { opacity: 0.85; font-size: 14px; }
  .score-section { display: flex; align-items: center; justify-content: center; padding: 30px; gap: 40px; background: #f8fafc; }
  .score-circle { width: 120px; height: 120px; border-radius: 50%; background: ${scoreColor}; display: flex; align-items: center; justify-content: center; flex-direction: column; color: white; }
  .score-circle .score-num { font-size: 36px; font-weight: 700; }
  .score-circle .score-label { font-size: 12px; opacity: 0.9; }
  .breakdown { flex: 1; max-width: 400px; }
  .breakdown h3 { font-size: 16px; margin-bottom: 12px; color: #475569; }
  .bar-item { margin-bottom: 10px; }
  .bar-label { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 4px; }
  .bar-track { background: #e2e8f0; border-radius: 4px; height: 8px; }
  .bar-fill { height: 8px; border-radius: 4px; background: linear-gradient(90deg, #6366f1, #8b5cf6); }
  .summary { padding: 20px 30px; background: #fff; border-bottom: 1px solid #e2e8f0; }
  .summary h3 { font-size: 16px; color: #475569; margin-bottom: 8px; }
  .summary p { color: #64748b; line-height: 1.6; }
  .strengths-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; padding: 20px 30px; }
  .strength-box, .improve-box { padding: 16px; border-radius: 8px; }
  .strength-box { background: #f0fdf4; border-left: 4px solid #10b981; }
  .improve-box { background: #fff7ed; border-left: 4px solid #f59e0b; }
  .box-title { font-weight: 600; font-size: 14px; margin-bottom: 8px; }
  .box-list { font-size: 13px; color: #64748b; }
  .box-list li { margin-bottom: 4px; }
  .questions-section { padding: 20px 30px; }
  .questions-section h2 { font-size: 20px; margin-bottom: 16px; color: #1e293b; }
  .question-block { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px; margin-bottom: 16px; }
  .q-header { font-weight: 600; font-size: 14px; color: #1e293b; margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid #e2e8f0; }
  .label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #94a3b8; margin-bottom: 6px; }
  .answer-section { margin-bottom: 12px; }
  .answer-text { font-size: 13px; color: #475569; line-height: 1.5; }
  .eval-grid { display: grid; grid-template-columns: 80px 1fr; gap: 12px; margin-bottom: 12px; }
  .score-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; color: white; font-weight: 700; font-size: 14px; }
  .ideal-section, .tip-section { padding: 10px; border-radius: 6px; margin-bottom: 8px; font-size: 13px; line-height: 1.5; }
  .ideal-section { background: #eff6ff; color: #1d4ed8; }
  .tip-section { background: #fef3c7; color: #92400e; }
  .meta { padding: 16px 30px; background: #f1f5f9; text-align: center; font-size: 12px; color: #94a3b8; }
  .page-break { page-break-before: always; }
</style>
</head>
<body>
  <div class="header">
    <h1>MockInt — Interview Report</h1>
    <p>Generated ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
  </div>

  <div class="score-section">
    <div class="score-circle">
      <span class="score-num">${overallScore}</span>
      <span class="score-label">/ 100</span>
    </div>
    <div class="breakdown">
      <h3>Performance Breakdown</h3>
      ${[
        ['Technical Knowledge', breakdown?.technicalKnowledge],
        ['Communication Clarity', breakdown?.communicationClarity],
        ['Problem Solving', breakdown?.problemSolving],
        ['Confidence & Tone', breakdown?.confidenceTone],
        ['Answer Depth', breakdown?.answerDepth],
      ].map(([label, val]) => `
        <div class="bar-item">
          <div class="bar-label"><span>${label}</span><span>${val || 0}%</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${val || 0}%"></div></div>
        </div>
      `).join('')}
    </div>
  </div>

  <div class="summary">
    <h3>Overall Assessment</h3>
    <p>${escapeHtml(breakdown?.overallSummary || '')}</p>
  </div>

  <div class="strengths-grid">
    <div class="strength-box">
      <div class="box-title">✅ Top Strengths</div>
      <ul class="box-list">${(breakdown?.topStrengths || []).map(s => `<li>• ${escapeHtml(s)}</li>`).join('')}</ul>
    </div>
    <div class="improve-box">
      <div class="box-title">📈 Areas to Improve</div>
      <ul class="box-list">${(breakdown?.areasToImprove || []).map(s => `<li>• ${escapeHtml(s)}</li>`).join('')}</ul>
    </div>
  </div>

  <div class="questions-section">
    <h2>Question-by-Question Breakdown</h2>
    ${questionsHTML}
  </div>

  <div class="meta">
    Mode: ${meta?.mode || '-'} | Difficulty: ${meta?.difficulty || '-'} | Duration: ${meta?.duration || '-'} min | 
    Questions: ${meta?.answeredQuestions || 0}/${meta?.totalQuestions || 0} | 
    Completed: ${meta?.completedAt ? new Date(meta.completedAt).toLocaleString() : '-'}
  </div>
</body>
</html>`;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

module.exports = { generatePDFReport };
