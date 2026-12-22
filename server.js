const express = require('express');
const path = require('node:path');
const {
  getAiStatus,
  resolveBookAiFilePath,
  readBookExplanations,
  explainVerse
} = require('./ai-service');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use(express.json({ limit: '256kb' }));

app.get('/api/ai/status', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.json(getAiStatus());
});

app.get('/api/ai/explanations/:bookId', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  try {
    const bookId = String(req.params.bookId || '').trim();
    resolveBookAiFilePath(bookId);
    const data = readBookExplanations(bookId);
    res.json(data);
  } catch (err) {
    res.status(400).json({ error: err?.message || 'Libro no válido.' });
  }
});

app.post('/api/ai/explain-verse', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const result = await explainVerse({
      bookId: body.bookId,
      chapterKey: body.chapterKey,
      verseKey: body.verseKey,
      otEdition: body.otEdition,
      ntMode: body.ntMode,
      force: Boolean(body.force)
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    const status = Number(err?.statusCode || err?.status || 500);
    const httpStatus = status >= 400 && status < 600 ? status : 500;
    const message = err?.message || 'No se pudo generar la explicación gramatical.';
    res.status(httpStatus).json({ ok: false, error: message, code: err?.code || null });
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ ok: false, error: 'Ruta de API no encontrada.' });
});

app.use(express.static(__dirname, {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.webmanifest')) {
      res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    }
    if (filePath.endsWith('.json.gz')) {
      res.setHeader('Content-Type', 'application/octet-stream');
    }
    if (
      filePath.endsWith('sw.js') ||
      filePath.endsWith('offline_inventory.json') ||
      filePath.endsWith('greek_grammar_rules.json') ||
      filePath.includes(`${path.sep}ai_explanations${path.sep}`) ||
      filePath.endsWith('.html') ||
      filePath.endsWith('.js') ||
      filePath.endsWith('.css')
    ) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    }
  }
}));

app.use((req, res) => {
  if (req.method === 'GET' && !path.extname(req.path)) {
    return res.sendFile(path.join(__dirname, 'index.html'));
  }
  return res.status(404).send('Not found');
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
