import { ChatRequestSchema } from '../shared/schemas.js';
import { generateChatReply } from '../shared/chatbot.js';
import { enforceRateLimit } from '../server/rateLimit.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!(await enforceRateLimit(req, res))) return;
  const parsed = ChatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid chat payload.' });
  }
  const result = await generateChatReply(parsed.data);
  return res.status(200).json(result);
}
