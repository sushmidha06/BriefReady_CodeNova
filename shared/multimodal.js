import { extractTextFromUpload } from './ragEngine.js';

export const MULTIMODAL_LIMITS = {
  maxImageBytes: 3 * 1024 * 1024,
  maxDocBytes: 3 * 1024 * 1024,
  maxAudioBytes: 3 * 1024 * 1024,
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
    throw new Error('File exceeds 3 MB limit.');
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
 * Server-side vision OCR is disabled (it needed a pay-per-use provider).
 * Screenshots and scanned PDFs are read with free in-browser Tesseract.js OCR instead.
 */
export async function extractImageTextServer() {
  return {
    usedServerVision: false,
    text: '',
    message: 'Server vision OCR is not used; the browser runs free Tesseract OCR.'
  };
}

/**
 * Speech-to-Text via Groq Whisper (free tier).
 * Never fakes transcription if no speech API key is configured.
 */
export async function transcribeAudioBuffer({ filename = 'voice.webm', mimeType = 'audio/webm', base64Content = '' }) {
  const groqKey = typeof process !== 'undefined' ? process.env?.GROQ_API_KEY : undefined;

  if (!groqKey) {
    const err = new Error(
      'Speech-to-text service is not configured on this server (missing GROQ_API_KEY). Add a free Groq key or paste/edit the transcript manually.'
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
    const err = new Error('Audio file exceeds 3 MB limit.');
    err.statusCode = 400;
    throw err;
  }

  const endpoint = 'https://api.groq.com/openai/v1/audio/transcriptions';
  const apiKey = groqKey;
  const model = 'whisper-large-v3-turbo';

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
