import('./server.js').then(({ default: app }) => {
  console.log('has app.router', !!app.router);
  console.log('has app._router', !!app._router);
  const display = (name, router) => {
    if (!router) { console.log(name, 'missing'); return; }
    console.log('\n' + name + ' stack length', router.stack?.length);
    router.stack?.forEach((layer,i)=>{
      const route = layer.route;
      console.log(i, layer.name, layer.path, route ? `${route.path} ${Object.keys(route.methods)}` : 'no route');
    });
  };
  display('app.router', app.router);
  display('app._router', app._router);
  process.exit(0);
}).catch(err=>{ console.error(err); process.exit(1); });
