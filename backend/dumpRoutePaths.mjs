import('./server.js').then((m)=>{
  const app=m.default;
  const router = app.router || app._router;
  if(!router){ console.log('no router'); process.exit(0); }
  router.stack?.forEach((layer,i)=>{
    if(layer.route){
      const path = layer.route.path;
      const codes = Array.from(path).map((c)=>c.codePointAt(0));
      console.log(i, JSON.stringify(path), codes);
    }
  });
  process.exit(0);
}).catch((e)=>{ console.error(e); process.exit(1); });
