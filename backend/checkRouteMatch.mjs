import('./server.js').then(({ default: app }) => {
  const req = {
    method: 'GET',
    url: '/api/transactions',
    headers: {},
    originalUrl: '/api/transactions',
    pathname: '/api/transactions',
  };
  const res = {
    statusCode: 200,
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    write() {},
    end(chunk) { if (chunk) console.log('end chunk', chunk.toString?.() || chunk); console.log('ended'); },
    json(data) { console.log('json', data); this.end(); },
    sendStatus(code) { console.log('sendStatus', code); this.statusCode = code; this.end(); },
  };
  app.handle(req, res, (err) => {
    if (err) console.error('next err', err);
    else console.log('next called');
  });
}).catch((err) => {
  console.error('import error', err);
  process.exit(1);
});
