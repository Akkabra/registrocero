import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import {
  analyzeCaptureToClip,
  verifyFirebaseBearerToken,
} from './server/captureClip.ts';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '32kb' }));

  app.post('/api/capture-clip', async (req, res) => {
    try {
      const authenticated = await verifyFirebaseBearerToken(
        req.headers.authorization
      );
      if (!authenticated) {
        res.status(401).json({
          error: 'Debes iniciar sesión para convertir capturas con IA.',
        });
        return;
      }

      const body = req.body as { input?: unknown; episodeCode?: unknown };
      if (typeof body?.input !== 'string' || !body.input.trim()) {
        res.status(400).json({
          error: 'Pega una URL o texto válido en el Inbox de Captura.',
        });
        return;
      }

      const episodeCode =
        typeof body.episodeCode === 'string'
          ? body.episodeCode.trim().slice(0, 20)
          : undefined;

      const clip = await analyzeCaptureToClip(body.input, episodeCode);
      res.status(200).json(clip);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Error al procesar la captura con Gemini.';
      const status =
        message.includes('GEMINI_API_KEY')
          ? 503
          : message.includes('URL') || message.includes('Pega')
            ? 400
            : 502;
      res.status(status).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !hmrDisabled,
        ws: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`REGISTRO CERO server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
