import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleFeedbackRequest } from '../server/coachService';

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
): Promise<void> {
  await handleFeedbackRequest(req, res);
}
