import {
  extractDocumentContent,
  extractImageTextServer,
  MULTIMODAL_LIMITS,
  transcribeAudioBuffer
} from '../shared/multimodal.js';
import { enforceRateLimit } from '../server/rateLimit.js';

export default async function handler(req, res) {
  if (!(await enforceRateLimit(req, res))) return;
  if (req.method === 'GET') {
    return res.status(200).json({
      limits: MULTIMODAL_LIMITS,
      serverVisionConfigured: false,
      speechToTextConfigured: Boolean(process.env.GROQ_API_KEY)
    });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const body = req.body || {};
  const mode = body.mode || 'document';

  try {
    if (mode === 'document') {
      if (!body.base64Content && !body.rawText) {
        return res.status(400).json({ error: 'Document content is required.' });
      }
      if (body.rawText) {
        return res.status(200).json({ text: String(body.rawText).trim(), needsOcrFallback: false, format: 'text' });
      }
      const result = await extractDocumentContent({
        filename: body.filename || 'document.txt',
        mimeType: body.mimeType || '',
        base64Content: body.base64Content
      });
      return res.status(200).json(result);
    }

    if (mode === 'image') {
      if (!body.base64Content) {
        return res.status(400).json({ error: 'Image base64Content is required.' });
      }
      const result = await extractImageTextServer({
        base64Content: body.base64Content,
        mimeType: body.mimeType || 'image/png'
      });
      return res.status(200).json(result);
    }

    if (mode === 'audio') {
      if (!body.base64Content) {
        return res.status(400).json({ error: 'Audio base64Content is required.' });
      }
      const result = await transcribeAudioBuffer({
        filename: body.filename || 'voice.webm',
        mimeType: body.mimeType || 'audio/webm',
        base64Content: body.base64Content
      });
      return res.status(200).json(result);
    }

    return res.status(400).json({ error: `Unknown multimodal mode: ${mode}` });
  } catch (e) {
    return res.status(e.statusCode || 400).json({ error: e.message || 'Extraction failed.' });
  }
}
