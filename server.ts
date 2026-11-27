import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import analyzeRevisionHandler from './api/analyze-revision.js';
import feedbackHandler from './api/feedback.js';
import healthHandler from './api/health.js';
import topicsHandler from './api/topics.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    healthHandler(_req, res);
  });

  app.post('/api/topics', async (req: Request, res: Response) => {
    await topicsHandler(req, res);
  });

  app.post('/api/feedback', async (req: Request, res: Response) => {
    await feedbackHandler(req, res);
  });

  app.post('/api/analyze-revision', async (req: Request, res: Response) => {
    await analyzeRevisionHandler(req, res);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FIVE ALIVE server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
