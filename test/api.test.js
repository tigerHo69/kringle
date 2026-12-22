import assert from 'node:assert/strict';
import { test } from 'node:test';
import vercel from '../api/index.js';
import { createHandler } from '../src/api/handler.js';
import { PRESENTS } from '../src/api/presents.js';

const now = () => new Date('2025-12-24T23:59:00Z');
const make = (options) => createHandler({ random: () => 0, now, limit: Infinity, ...options });
const ask = (path, init, handle = make()) => handle(new Request(`http://pole${path}`, init));
const json = async (path) => (await ask(path)).json();

test('every present can be requested by name', async () => {
  for (const [name, { emoji, points, says }] of Object.entries(PRESENTS)) {
    assert.match(name, /^[a-z-]+$/);
    assert.ok(emoji && says.length && Number.isInteger(points), name);
    assert.deepEqual(await json(`/${name}`), { present: name, emoji, message: says[0], nice_points: points });
  }
});

test('nice people get presents and naughty people get coal', async () => {
  assert.equal((await json('/presents?name=Santa')).present, 'milk');
  assert.equal((await json('/socks?name=Santa')).to, 'Santa');
  assert.equal((await json('/presents?name=Krampus')).present, 'coal');
  assert.equal((await json('/milk?name=Krampus')).present, 'coal');
  assert.equal((await ask('/presents', {}, make({ random: () => 0.999 }))).status, 200);
});

test('verdicts never change', async () => {
  const first = await json('/naughty-or-nice/Tiny%20Tim');
  assert.equal(first.name, 'Tiny Tim');
  assert.deepEqual(await json('/naughty-or-nice?name=Tiny+Tim'), first);
  assert.equal((await json('/naughty-or-nice/krampus')).verdict, 'naughty');
  assert.equal((await ask('/naughty-or-nice')).status, 400);
});

test('reindeer, sleeps and coffee', async () => {
  assert.match((await json('/reindeer/Rudolph')).message, /Nose/);
  assert.equal(Object.keys((await json('/reindeer')).reindeer).length, 9);
  assert.equal((await json('/sleeps')).sleeps, 1);
  assert.equal((await ask('/coffee')).status, 418);
});

test('bad requests get useful answers', async () => {
  assert.match((await json('/mlik')).error, /Did you mean \/milk/);
  for (const path of ['/constructor', '/reindeer/constructor', '/milk/extra', '/a/b/c']) {
    assert.equal((await ask(path)).status, 404, path);
  }
  assert.equal((await ask('/%E0%A4%A')).status, 400);
  assert.equal((await ask(`/milk?name=${'x'.repeat(61)}`)).status, 400);
  assert.equal((await ask('/milk', { method: 'POST' })).status, 405);
});

test('formats', async () => {
  const text = await ask('/milk?format=text');
  assert.match(text.headers.get('content-type'), /text\/plain/);
  assert.equal(await text.text(), '🥛 Santa drank it. Whole milk, good choice.\n');
  const html = await ask('/', { headers: { accept: 'text/html' } });
  assert.match(html.headers.get('content-type'), /text\/html/);
  assert.ok((await json('/')).endpoints);
  assert.equal(await (await ask('/milk', { method: 'HEAD' })).text(), '');
  assert.equal((await ask('/milk')).headers.get('access-control-allow-origin'), '*');
});

test('the rate limit is per visitor and resets each minute', () => {
  let time = 0;
  const handle = make({ limit: 2, now: () => new Date(time) });
  const status = (ip) => handle(new Request('http://pole/milk'), { ip }).status;
  assert.deepEqual([status('a'), status('a'), status('a'), status('b')], [200, 200, 429, 200]);
  time = 60_000;
  assert.equal(status('a'), 200);
});

test('the Vercel entry point finds the path either way', async () => {
  for (const url of ['http://pole/socks', 'http://pole/api?__path=/socks']) {
    assert.equal((await (await vercel.fetch(new Request(url))).json()).present, 'socks');
  }
});
