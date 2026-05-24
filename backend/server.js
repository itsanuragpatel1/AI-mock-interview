require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const resumeRoutes = require('./routes/resume');
const interviewRoutes = require('./routes/interview');
const ttsRoutes = require('./routes/tts');
const reportRoutes = require('./routes/report');
const { handleSTTWebSocket } = require('./services/deepgramSTT');

const app = express();
const server = http.createServer(app);

// WebSocket server
const wss = new WebSocket.Server({ server, path: '/ws/stt' });
wss.on('connection', (ws, req) => {
  console.log('[WS] New STT connection');
  handleSTTWebSocket(ws, req);
});

// Middleware
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:5173',
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
  ],
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Routes
app.use('/api/resume', resumeRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/tts', ttsRoutes);
app.use('/api/report', reportRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`\n🚀 MockInt Backend running on http://localhost:${PORT}`);
  console.log(`📡 WebSocket STT endpoint: ws://localhost:${PORT}/ws/stt`);
  console.log(`🔑 Groq key: ${process.env.GROQ_API_KEY ? '✅ Set' : '❌ Missing'}`);
  console.log(`🔑 Deepgram key: ${process.env.DEEPGRAM_API_KEY ? '✅ Set' : '❌ Missing'}\n`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n❌ Port ${PORT} is already in use.`);
    console.error(`   Run: Get-NetTCPConnection -LocalPort ${PORT} | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }`);
    console.error(`   Then restart the server.\n`);
    process.exit(1);
  } else {
    throw err;
  }
});
