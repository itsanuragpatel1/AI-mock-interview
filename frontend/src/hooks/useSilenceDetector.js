import { useEffect, useRef, useCallback } from 'react';

const SILENCE_THRESHOLD = 0.01;   // RMS level below which is considered silence
const SILENCE_DURATION_MS = 10000; // 10 seconds

/**
 * Detects prolonged silence from the microphone stream.
 * Calls onSilence after SILENCE_DURATION_MS of quiet.
 */
export function useSilenceDetector({ stream, isActive, onSilence }) {
  const analyserRef = useRef(null);
  const audioContextRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const rafRef = useRef(null);

  const cleanup = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (analyserRef.current) {
      analyserRef.current.disconnect();
      analyserRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!stream || !isActive) {
      cleanup();
      return;
    }

    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    const source = audioContext.createMediaStreamSource(stream);
    source.connect(analyser);

    audioContextRef.current = audioContext;
    analyserRef.current = analyser;

    const data = new Uint8Array(analyser.frequencyBinCount);
    let silenceStart = null;
    let silenceTriggered = false;

    const checkLevel = () => {
      analyser.getByteTimeDomainData(data);

      // Calculate RMS
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const normalized = (data[i] - 128) / 128;
        sum += normalized * normalized;
      }
      const rms = Math.sqrt(sum / data.length);

      if (rms < SILENCE_THRESHOLD) {
        if (!silenceStart) silenceStart = Date.now();
        const elapsed = Date.now() - silenceStart;
        if (elapsed >= SILENCE_DURATION_MS && !silenceTriggered) {
          silenceTriggered = true;
          onSilence?.();
        }
      } else {
        silenceStart = null;
        silenceTriggered = false;
      }

      rafRef.current = requestAnimationFrame(checkLevel);
    };

    rafRef.current = requestAnimationFrame(checkLevel);

    return cleanup;
  }, [stream, isActive, onSilence, cleanup]);
}
