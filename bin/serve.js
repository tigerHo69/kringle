#!/usr/bin/env node
import { createServer } from 'node:http';
import { createHandler } from '../src/api/handler.js';

const handle = createHandler();
const port = Number(process.env.PORT ?? 2512);

createServer(async (req, res) => {
  let url;
  try {
    url = new URL(`http://localhost${req.url}`);
  } catch {
    res.writeHead(400).end();
    return;
  }
  // Only the method, URL and Accept header matter, so bodies are ignored.
  const request = { url: url.href, method: req.method, headers: new Headers({ accept: req.headers.accept ?? '' }) };
  const response = handle(request, { ip: req.socket.remoteAddress });
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(await response.text());
}).listen(port, () => console.log(`Santa is listening on http://localhost:${port}`));
