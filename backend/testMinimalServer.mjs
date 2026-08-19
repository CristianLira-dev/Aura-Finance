import express from 'express';
const app = express();
const port = 3001;

app.use(express.json());
app.get('/api/transactions', (_req, res) => res.json([{ id: 1, text: 'ok' }]));
app.post('/api/transactions', (req, res) => res.json({ received: req.body }));
app.patch('/api/transactions/:id', (req, res) => res.json({ patched: req.body, id: req.params.id }));

const server = app.listen(port, async () => {
  console.log(`minimal server running on http://localhost:${port}`);
  const res = await fetch(`http://localhost:${port}/api/transactions`);
  console.log('GET status', res.status, await res.text());
  const res2 = await fetch(`http://localhost:${port}/api/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ x: 1 }),
  });
  console.log('POST status', res2.status, await res2.text());
  server.close();
});
