const { createClient, LiveTranscriptionEvents } = require('@deepgram/sdk');

const deepgramClient = createClient(process.env.DEEPGRAM_API_KEY);

/**
 * Handle a WebSocket connection from frontend for real-time STT.
 * The frontend sends raw audio chunks; we proxy them to Deepgram
 * and relay transcription events back.
 */
async function handleSTTWebSocket(clientWs, req) {
  let dgConnection = null;
  let isConnected = false;

  try {
    // Create Deepgram live connection
    dgConnection = deepgramClient.listen.live({
      model: 'nova-2',
      language: 'en-US',
      smart_format: true,
      interim_results: true,
      utterance_end_ms: 1500,
      vad_events: true,
      endpointing: 500,
      encoding: 'linear16',
      sample_rate: 16000,
    });

    dgConnection.on(LiveTranscriptionEvents.Open, () => {
      isConnected = true;
      console.log('[Deepgram] STT connection opened');
      clientWs.send(JSON.stringify({ type: 'stt_ready' }));
    });

    dgConnection.on(LiveTranscriptionEvents.Transcript, (data) => {
      if (clientWs.readyState === 1) {
        const transcript = data.channel?.alternatives?.[0]?.transcript || '';
        const isFinal = data.is_final;
        const speechFinal = data.speech_final;

        clientWs.send(JSON.stringify({
          type: 'transcript',
          transcript,
          isFinal,
          speechFinal,
          confidence: data.channel?.alternatives?.[0]?.confidence || 0,
        }));
      }
    });

    dgConnection.on(LiveTranscriptionEvents.UtteranceEnd, (data) => {
      if (clientWs.readyState === 1) {
        clientWs.send(JSON.stringify({ type: 'utterance_end' }));
      }
    });

    dgConnection.on(LiveTranscriptionEvents.SpeechStarted, () => {
      if (clientWs.readyState === 1) {
        clientWs.send(JSON.stringify({ type: 'speech_started' }));
      }
    });

    dgConnection.on(LiveTranscriptionEvents.Error, (err) => {
      console.error('[Deepgram STT Error]', err);
      if (clientWs.readyState === 1) {
        clientWs.send(JSON.stringify({ type: 'error', message: err.message }));
      }
    });

    dgConnection.on(LiveTranscriptionEvents.Close, () => {
      isConnected = false;
      console.log('[Deepgram] STT connection closed');
    });

  } catch (err) {
    console.error('[STT Init Error]', err);
    clientWs.send(JSON.stringify({ type: 'error', message: 'Failed to connect to STT' }));
    return;
  }

  // Handle audio data from client
  clientWs.on('message', (data) => {
    if (Buffer.isBuffer(data) && isConnected && dgConnection) {
      try {
        dgConnection.send(data);
      } catch (err) {
        console.error('[STT Send Error]', err);
      }
    } else if (typeof data === 'string') {
      // Control messages
      try {
        const msg = JSON.parse(data);
        if (msg.type === 'stop' && dgConnection) {
          dgConnection.requestClose();
        }
      } catch {}
    }
  });

  // Clean up when client disconnects
  clientWs.on('close', () => {
    console.log('[WS] Client disconnected from STT');
    if (dgConnection && isConnected) {
      try {
        dgConnection.requestClose();
      } catch {}
    }
  });

  clientWs.on('error', (err) => {
    console.error('[WS Client Error]', err);
  });
}

module.exports = { handleSTTWebSocket };
