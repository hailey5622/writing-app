import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleTopicsRequest } from '../server/coachService';

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
): Promise<void> {
  await handleTopicsRequest(req, res);
}
