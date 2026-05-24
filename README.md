# MockInt — AI Mock Interview Platform

A full-stack AI-powered mock interview app with real-time voice interaction.

## Features
- **4 Interview Modes**: Resume, Topic, Job Description, Resume+JD Combined
- **Voice-First**: Real-time STT via Deepgram, AI speaks via Deepgram TTS
- **Intelligent AI**: Groq LLaMA-3.3-70B for questions, follow-ups, and evaluation  
- **Smart Flow**: Silence detection, natural acknowledgements, follow-up questions
- **Rich Reports**: Score breakdown, per-question feedback, PDF download

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React + Vite + Tailwind CSS + Framer Motion |
| Backend | Node.js + Express + WebSockets |
| STT | Deepgram Nova-2 (real-time streaming) |
| TTS | Deepgram Aura (streamed audio) |
| LLM | Groq LLaMA-3.3-70B Versatile |
| Resume Parse | pdf-parse + mammoth + LLM |
| PDF Reports | Puppeteer |

## Setup

### 1. API Keys

Edit `backend/.env`:
```
GROQ_API_KEY=your_groq_api_key        # console.groq.com
DEEPGRAM_API_KEY=your_deepgram_key    # console.deepgram.com
```

### 2. Install & Run Backend
```bash
cd backend
npm install
npm run dev
# Runs on http://localhost:3001
```

### 3. Install & Run Frontend
```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:5173
```

## Interview Flow

1. **Home** → Pick interview mode
2. **Setup** → Upload resume / paste JD / pick topics → Choose duration & difficulty → Mic check
3. **Interview** → Live voice session with AI interviewer Alex
4. **Report** → Detailed evaluation with PDF download

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/resume/parse` | Parse uploaded resume |
| POST | `/api/interview/start` | Start interview session |
| POST | `/api/interview/next` | Submit answer, get next question |
| POST | `/api/interview/finish` | Generate final report |
| POST | `/api/tts/stream` | Stream TTS audio |
| POST | `/api/report/pdf` | Generate PDF report |
| WS | `/ws/stt` | Real-time Deepgram STT proxy |

## Project Structure

```
mockInt/
├── backend/
│   ├── server.js
│   ├── routes/          # interview, resume, tts, report
│   ├── services/        # groq, deepgramSTT, deepgramTTS, resumeParser
│   └── utils/           # promptBuilder, reportGenerator
└── frontend/
    └── src/
        ├── pages/       # Home, Setup, Interview, Report
        ├── components/
        ├── hooks/       # useInterview, useDeepgramSTT, useAudioPlayer, useSilenceDetector
        └── store/       # Zustand (interviewStore)
```
