import {
  chunkDocument,
  extractTextFromUpload,
  searchKnowledgeRAG,
  summarizeDocument
} from '../shared/ragEngine.js';
import { enforceRateLimit } from '../server/rateLimit.js';

export default async function handler(req, res) {
  if (!(await enforceRateLimit(req, res))) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const body = req.body || {};
  const action = body.action || 'upload';

  if (action === 'upload') {
    const { filename = 'document.txt', mimeType = '', base64Content = '', rawText = '', projectId = null } = body;
    let extracted = rawText;

    if (!extracted && base64Content) {
      try {
        const buffer = Buffer.from(base64Content, 'base64');
        extracted = await extractTextFromUpload({ filename, mimeType, buffer });
      } catch (e) {
        return res.status(400).json({ error: `Could not parse ${filename}: ${e.message}` });
      }
    }

    if (!extracted || extracted.trim().length < 4) {
      return res.status(400).json({ error: 'No readable text found in uploaded document.' });
    }

    const docId = `doc-${Date.now()}`;
    const summaryInfo = summarizeDocument(filename, extracted);
    const chunks = chunkDocument({
      docId,
      title: filename,
      text: extracted,
      sourceType: 'document',
      projectId
    });

    return res.status(201).json({
      document: {
        id: docId,
        title: filename,
        projectId,
        wordCount: summaryInfo.wordCount,
        summary: summaryInfo.summary,
        highlights: summaryInfo.highlights,
        chunkCount: chunks.length,
        preview: extracted.slice(0, 500),
        uploadedAt: new Date().toISOString()
      },
      chunks
    });
  }

  if (action === 'search') {
    const result = await searchKnowledgeRAG(body.chunks || [], body.query || '', {
      projectId: body.projectId || null,
      topK: Number(body.topK) || 5
    });
    return res.status(200).json(result);
  }

  return res.status(400).json({ error: `Unknown documents action: ${action}` });
}
