import { useRef, useCallback, useState } from 'react';

const TTS_URL = 'http://localhost:3001/api/tts/stream';

/**
 * Manages TTS audio playback with chunked streaming.
 * Fetches audio from backend and plays it immediately using Web Audio API.
 */
export function useAudioPlayer() {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const abortControllerRef = useRef(null);

  const stop = useCallback(() => {
    // Abort any in-flight fetch
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    // Stop audio element
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const speak = useCallback(async (text, { onStart, onEnd, onError } = {}) => {
    if (!text || !text.trim()) return;

    // Stop any current playback immediately
    stop();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch(TTS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
        signal: controller.signal,
      });

      if (!response.ok) throw new Error('TTS request failed');

      const blob = await response.blob();
      const url = URL.createObjectURL(new Blob([blob], { type: 'audio/wav' }));

      const audio = new Audio(url);
      audioRef.current = audio;

      audio.onplay = () => {
        setIsPlaying(true);
        onStart?.();
      };

      audio.onended = () => {
        setIsPlaying(false);
        URL.revokeObjectURL(url);
        audioRef.current = null;
        onEnd?.();
      };

      audio.onerror = (e) => {
        setIsPlaying(false);
        URL.revokeObjectURL(url);
        audioRef.current = null;
        onError?.(e);
      };

      await audio.play();
    } catch (err) {
      if (err.name === 'AbortError') {
        // Intentionally stopped — not an error
        setIsPlaying(false);
        return;
      }
      console.error('[TTS Player Error]', err);
      setIsPlaying(false);
      onError?.(err);
    }
  }, [stop]);

  return { speak, stop, isPlaying };
}
