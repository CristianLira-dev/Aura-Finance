import('./server.js').then((m) => {
  const app = m.default;
  const router = app.router || app._router;
  if (!router) {
    console.log('No router found on app');
    process.exit(0);
  }
  console.log('router stack length', router.stack?.length);
  for (const [i, layer] of (router.stack || []).entries()) {
    if (layer.route) {
      console.log(i, 'route', layer.route.path, Object.keys(layer.route.methods));
    } else {
      console.log(i, 'middleware', layer.name, layer.path);
    }
  }
  process.exit(0);
}).catch((err) => {
  console.error('failed import', err);
  process.exit(1);
});
