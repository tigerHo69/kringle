#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createHandler } from '../src/api/handler.js';

const handle = createHandler();
const port = Number(process.env.PORT ?? 2512);

createServer(async (req, res) => {
  let url;
  try {
    url = new URL(`http://${req.headers.host ?? 'localhost'}${req.url}`);
  } catch {
    res.writeHead(400).end();
    return;
  }
  // Vercel serves public/ by itself. Here, only the preview cards need it.
  const card = /^\/cards\/(home|nice|naughty)\.png$/.exec(url.pathname);
  if (card) {
    const image = await readFile(new URL(`../public/cards/${card[1]}.png`, import.meta.url));
    res.writeHead(200, { 'content-type': 'image/png' }).end(image);
    return;
  }
  // Only the method, URL and these headers matter, so bodies are ignored.
  const headers = new Headers({ accept: req.headers.accept ?? '', 'user-agent': req.headers['user-agent'] ?? '' });
  const request = { url: url.href, method: req.method, headers };
  const response = handle(request, { ip: req.socket.remoteAddress });
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(await response.text());
}).listen(port, () => console.log(`Santa is listening on http://localhost:${port}`));
