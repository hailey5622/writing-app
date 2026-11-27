import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleAnalyzeRevisionRequest } from '../server/coachService';

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
): Promise<void> {
  await handleAnalyzeRevisionRequest(req, res);
}
