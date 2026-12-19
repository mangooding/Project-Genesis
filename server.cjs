'use strict';
// Local preview for the app only. No directory listing, writes or workspace access.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const port = Number(process.argv[2] || 43127);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Choose a port from 1024 to 65535.');
const host = '127.0.0.1';
const address = `http://${host}:${port}/`;
const file = path.join(__dirname,'index.html');
fs.accessSync(file, fs.constants.R_OK);
const server = http.createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  if (![`${host}:${port}`,`localhost:${port}`].includes(req.headers.host)) return res.writeHead(403).end();
  if (req.method!=='GET' && req.method!=='HEAD') return res.writeHead(405,{Allow:'GET, HEAD'}).end();
  if (req.url==='/favicon.ico') return res.writeHead(204).end();
  const worker = req.url === '/preview-worker.js';
  if (!worker && !['/','/index.html'].includes(req.url.split('?')[0])) return res.writeHead(404).end();
  if (!worker) res.setHeader('Server-Timing','genesis-preview');
  fs.readFile(worker ? path.join(__dirname,'preview-worker.js') : file,(err,data)=>{
    if (err) return res.writeHead(503).end('Run node build.cjs to rebuild the app.');
    const type = worker ? 'text/javascript' : 'text/html';
    res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Content-Length':data.length});
    res.end(data);
  });
});
server.on('error',err=>{
  console.error(err.code==='EADDRINUSE' ? `Port ${port} is busy. Try node server.cjs ${port+1}.` : err.message);
  process.exitCode=1;
});
server.listen(port,host,()=>console.log('Project Genesis  '+address));
