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

  const connect = useCallback(async () => {
    try {
      // Get microphone access
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: SAMPLE_RATE,
          channelCount: 1,
        },
      });
      mediaStreamRef.current = stream;

      // Connect WebSocket
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;
      ws.binaryType = 'arraybuffer';

      ws.onopen = () => {
        console.log('[STT WS] Connected');
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);

          switch (msg.type) {
            case 'stt_ready':
              setIsReady(true);
              startAudioProcessing(stream);
              break;

            case 'transcript':
              if (msg.transcript) {
                if (msg.speechFinal || msg.isFinal) {
                  onFinalTranscript?.(msg.transcript);
                } else {
                  onInterimTranscript?.(msg.transcript);
                }
              }
              break;

            case 'speech_started':
              onSpeechStart?.();
              break;

            case 'utterance_end':
              onUtteranceEnd?.();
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
  }, [onFinalTranscript, onInterimTranscript, onSpeechStart, onUtteranceEnd]);

  const startAudioProcessing = useCallback((stream) => {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)({
      sampleRate: SAMPLE_RATE,
    });
    audioContextRef.current = audioContext;

    const source = audioContext.createMediaStreamSource(stream);
    const processor = audioContext.createScriptProcessor(4096, 1, 1);
    processorRef.current = processor;

    processor.onaudioprocess = (e) => {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
      if (isMuted) return;

      const inputData = e.inputBuffer.getChannelData(0);
      // Convert float32 to int16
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
  }, [isMuted]);

  const disconnect = useCallback(() => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.send(JSON.stringify({ type: 'stop' }));
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsReady(false);
    setIsStreaming(false);
  }, []);

  // Update mute state without reconnecting
  useEffect(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !isMuted;
      });
    }
  }, [isMuted]);

  useEffect(() => {
    return () => disconnect();
  }, [disconnect]);

  return { connect, disconnect, isReady, isStreaming };
}
