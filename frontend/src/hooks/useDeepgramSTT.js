import { useEffect, useRef, useCallback, useState } from 'react';
import useInterviewStore from '../store/interviewStore';

const WS_URL = 'ws://localhost:3001/ws/stt';
const SAMPLE_RATE = 16000;

export function useDeepgramSTT({ onFinalTranscript, onInterimTranscript, onSpeechStart, onUtteranceEnd }) {
  const wsRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const processorRef = useRef(null);
  const audioContextRef = useRef(null);
  const [isReady, setIsReady] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const isMuted = useInterviewStore(s => s.isMuted);
  const isMutedRef = useRef(isMuted);

  // ── Key fix: always-current callback refs ──────────────────────────────────
  // The WS onmessage handler is set up once at connect() time.
  // By storing callbacks in a ref and always reading the LATEST ref value,
  // we avoid stale closures — no need to re-open the socket when state changes.
  const callbacksRef = useRef({ onFinalTranscript, onInterimTranscript, onSpeechStart, onUtteranceEnd });

  // Update the ref every render (no deps needed — intentionally always fresh)
  useEffect(() => {
    callbacksRef.current = { onFinalTranscript, onInterimTranscript, onSpeechStart, onUtteranceEnd };
  });

  // Keep mute ref in sync
  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const startAudioProcessing = useCallback((stream) => {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: SAMPLE_RATE });
    audioContextRef.current = audioContext;

    const source = audioContext.createMediaStreamSource(stream);
    const processor = audioContext.createScriptProcessor(4096, 1, 1);
    processorRef.current = processor;

    processor.onaudioprocess = (e) => {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
      if (isMutedRef.current) return;

      const inputData = e.inputBuffer.getChannelData(0);
      const int16Data = new Int16Array(inputData.length);
      for (let i = 0; i < inputData.length; i++) {
        const s = Math.max(-1, Math.min(1, inputData[i]));
        int16Data[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
      }
      wsRef.current.send(int16Data.buffer);
    };

    source.connect(processor);
    processor.connect(audioContext.destination);
    setIsStreaming(true);
  }, []);

  const connect = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, sampleRate: SAMPLE_RATE, channelCount: 1 },
      });
      mediaStreamRef.current = stream;

      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;
      ws.binaryType = 'arraybuffer';

      ws.onopen = () => console.log('[STT WS] Connected');

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          // Always use the LATEST callbacks via ref — this is the core fix
          const cbs = callbacksRef.current;

          switch (msg.type) {
            case 'stt_ready':
              setIsReady(true);
              startAudioProcessing(stream);
              break;

            case 'transcript':
              if (msg.transcript) {
                if (msg.speechFinal || msg.isFinal) {
                  cbs.onFinalTranscript?.(msg.transcript);
                } else {
                  cbs.onInterimTranscript?.(msg.transcript);
                }
              }
              break;

            case 'speech_started':
              cbs.onSpeechStart?.();
              break;

            case 'utterance_end':
              cbs.onUtteranceEnd?.();
              break;

            case 'error':
              console.error('[STT Error]', msg.message);
              break;
          }
        } catch (e) {
          console.error('[STT WS Parse Error]', e);
        }
      };

      ws.onerror = (err) => console.error('[STT WS Error]', err);
      ws.onclose = () => {
        console.log('[STT WS] Disconnected');
        setIsReady(false);
        setIsStreaming(false);
      };
    } catch (err) {
      console.error('[STT Connect Error]', err);
    }
  }, [startAudioProcessing]); // No callback deps — uses refs internally

  const disconnect = useCallback(() => {
    if (processorRef.current) { processorRef.current.disconnect(); processorRef.current = null; }
    if (audioContextRef.current) { audioContextRef.current.close().catch(() => {}); audioContextRef.current = null; }
    if (mediaStreamRef.current) { mediaStreamRef.current.getTracks().forEach(t => t.stop()); mediaStreamRef.current = null; }
    if (wsRef.current) {
      try { wsRef.current.send(JSON.stringify({ type: 'stop' })); } catch {}
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsReady(false);
    setIsStreaming(false);
  }, []);

  // Mute/unmute audio tracks
  useEffect(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getAudioTracks().forEach(track => { track.enabled = !isMuted; });
    }
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => () => disconnect(), [disconnect]);

  return { connect, disconnect, isReady, isStreaming };
}
