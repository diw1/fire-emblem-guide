import http from 'node:http';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.mjs':'text/javascript; charset=utf-8','.pdf':'application/pdf'};
http.createServer(async(req,res)=>{
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if(pathname==='/theodora'){res.writeHead(308,{Location:'/theodora/'+new URL(req.url,'http://localhost').search});res.end();return;}
    const file = path.resolve(root, '.' + pathname + (pathname.endsWith('/')?'index.html':''));
    if (!file.startsWith(root)) {res.writeHead(403);res.end();return;}
    const content = await readFile(file);
    res.writeHead(200, {'Content-Type':mime[path.extname(file)] || 'application/octet-stream','Cache-Control':'no-store'});
    res.end(content);
  } catch {res.writeHead(404);res.end('Not found');}
}).listen(4187,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:4187'));
