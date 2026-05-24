const { createClient } = require('@deepgram/sdk');

const deepgramClient = createClient(process.env.DEEPGRAM_API_KEY);

/**
 * Stream TTS audio from Deepgram to response stream.
 * Uses Deepgram's Aura TTS for low-latency audio generation.
 */
async function streamTTS(text, voice, responseStream) {
  try {
    const response = await deepgramClient.speak.request(
      { text },
      {
        model: voice || 'aura-asteria-en',
        encoding: 'linear16',
        container: 'wav',
        sample_rate: 24000,
      }
    );

    const stream = await response.getStream();

    if (!stream) {
      throw new Error('No audio stream from Deepgram TTS');
    }

    // Pipe audio chunks to response
    const reader = stream.getReader();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        responseStream.write(Buffer.from(value));
      }
    }

    responseStream.end();
  } catch (err) {
    console.error('[Deepgram TTS Error]', err);
    throw err;
  }
}

module.exports = { streamTTS };
