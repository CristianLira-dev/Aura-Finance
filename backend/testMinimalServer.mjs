import express from 'express';
const app = express();
app.use(express.json());
app.get('/api/transactions', (req, res) => res.json([{ id:1, text:'ok' }]));
app.post('/api/transactions', (req, res) => res.json({ received:req.body }));
const server = app.listen(3007, async () => {
  console.log('minimal server running');
  const res = await fetch('http://localhost:3007/api/transactions');
  console.log('GET status', res.status, await res.text());
  const res2 = await fetch('http://localhost:3007/api/transactions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({x:1})});
  console.log('POST status', res2.status, await res2.text());
  server.close();
});
