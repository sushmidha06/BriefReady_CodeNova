import { extractTextFromUpload } from './ragEngine.js';

export const MULTIMODAL_LIMITS = {
  maxImageBytes: 4 * 1024 * 1024,
  maxDocBytes: 4.5 * 1024 * 1024,
  maxAudioBytes: 4.5 * 1024 * 1024,
  supportedDocs: ['.pdf', '.docx', '.txt', '.md', '.csv', '.json', '.eml'],
  supportedImages: ['.png', '.jpg', '.jpeg', '.webp'],
  supportedAudio: ['.mp3', '.wav', '.webm', '.m4a', '.ogg']
};

/**
 * Cleans exported .eml email text by extracting From/Subject headers and readable body.
 */
export function parseEmlText(rawEml) {
  const text = String(rawEml || '');
  const splitIdx = text.search(/\r?\n\r?\n/);
  if (splitIdx === -1) return text.trim();
  const headersRaw = text.slice(0, splitIdx);
  const bodyRaw = text.slice(splitIdx).trim();

  const subject = headersRaw.match(/^Subject:\s*(.+)$/im)?.[1]?.trim();
  const from = headersRaw.match(/^From:\s*(.+)$/im)?.[1]?.trim();
  const cleanedBody = bodyRaw
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+\n/g, '\n')
    .trim();

  return [
    from ? `From: ${from}` : '',
    subject ? `Subject: ${subject}` : '',
    '',
    cleanedBody
  ]
    .filter((l, i, arr) => l || (i > 0 && arr[i - 1]))
    .join('\n')
    .trim();
}

export async function extractDocumentContent({ filename = 'file.txt', mimeType = '', base64Content = '' }) {
  const lower = filename.toLowerCase();
  const buffer = Buffer.from(base64Content, 'base64');

  if (buffer.byteLength > MULTIMODAL_LIMITS.maxDocBytes) {
    throw new Error('File exceeds 4.5 MB limit.');
  }

  if (lower.endsWith('.eml')) {
    const text = parseEmlText(buffer.toString('utf-8'));
    return { text, needsOcrFallback: false, format: 'eml' };
  }

  const extAllowed = MULTIMODAL_LIMITS.supportedDocs.some((ext) => lower.endsWith(ext));
  if (!extAllowed && !mimeType.startsWith('text/')) {
    throw new Error(`Unsupported document format "${filename}". Supported: ${MULTIMODAL_LIMITS.supportedDocs.join(', ')}`);
  }

  const extracted = await extractTextFromUpload({ filename, mimeType, buffer });
  const isPdf = lower.endsWith('.pdf') || mimeType === 'application/pdf';
  return {
    text: extracted,
    needsOcrFallback: isPdf && extracted.trim().length < 20,
    format: isPdf ? 'pdf' : lower.split('.').pop() || 'text'
  };
}

/**
 * Vision OCR via OpenAI when OPENAI_API_KEY is configured on server.
 * When unconfigured, client runs real Tesseract.js OCR in the browser.
 */
export async function extractImageTextServer({ base64Content, mimeType = 'image/png' }) {
  const openAiKey = typeof process !== 'undefined' ? process.env?.OPENAI_API_KEY : undefined;
  if (!openAiKey) {
    return {
      usedServerVision: false,
      text: '',
      message: 'No server vision key configured; using browser Tesseract OCR.'
    };
  }

  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${openAiKey}`
    },
    body: JSON.stringify({
      model: process.env.OPENAI_VISION_MODEL || 'gpt-4o-mini',
      temperature: 0,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Extract all visible message/conversation text verbatim from this screenshot or scanned document. Preserve sender names or timestamps if visible. Do not summarize or invent text.'
            },
            {
              type: 'image_url',
              image_url: { url: `data:${mimeType};base64,${base64Content}` }
            }
          ]
        }
      ]
    })
  });

  if (!resp.ok) {
    throw new Error(`Vision OCR failed (${resp.status})`);
  }
  const data = await resp.json();
  return {
    usedServerVision: true,
    text: (data?.choices?.[0]?.message?.content || '').trim()
  };
}

/**
 * Speech-to-Text via OpenAI Whisper or Groq Whisper.
 * Never fakes transcription if no speech API key is configured.
 */
export async function transcribeAudioBuffer({ filename = 'voice.webm', mimeType = 'audio/webm', base64Content = '' }) {
  const openAiKey = typeof process !== 'undefined' ? process.env?.OPENAI_API_KEY : undefined;
  const groqKey = typeof process !== 'undefined' ? process.env?.GROQ_API_KEY : undefined;

  if (!openAiKey && !groqKey) {
    const err = new Error(
      'Speech-to-text service is not configured on this server (missing OPENAI_API_KEY or GROQ_API_KEY). Add an API key or paste/edit the transcript manually.'
    );
    err.statusCode = 503;
    throw err;
  }

  const buffer = Buffer.from(base64Content, 'base64');
  if (buffer.byteLength === 0) {
    const err = new Error('Uploaded audio file is empty.');
    err.statusCode = 400;
    throw err;
  }
  if (buffer.byteLength > MULTIMODAL_LIMITS.maxAudioBytes) {
    const err = new Error('Audio file exceeds 4.5 MB limit.');
    err.statusCode = 400;
    throw err;
  }

  const endpoint = openAiKey
    ? 'https://api.openai.com/v1/audio/transcriptions'
    : 'https://api.groq.com/openai/v1/audio/transcriptions';
  const apiKey = openAiKey || groqKey;
  const model = openAiKey ? 'whisper-1' : 'whisper-large-v3-turbo';

  const form = new FormData();
  const blob = new Blob([buffer], { type: mimeType || 'audio/webm' });
  form.append('file', blob, filename);
  form.append('model', model);

  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form
  });

  if (!resp.ok) {
    const detail = await resp.text().catch(() => '');
    const err = new Error(`Speech recognition failed (${resp.status}): ${detail.slice(0, 160)}`);
    err.statusCode = 502;
    throw err;
  }

  const data = await resp.json();
  const text = String(data?.text || '').trim();
  if (!text) {
    const err = new Error('Transcription returned empty text. Please check audio quality and retry.');
    err.statusCode = 422;
    throw err;
  }

  return { text, model };
}
