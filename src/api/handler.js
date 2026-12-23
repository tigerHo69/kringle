import { hashName, isNice, sleepsUntilChristmas } from '../builtins.js';
import { closest } from '../errors.js';
import { homePage, verdictPage } from './page.js';
import { NAUGHTY_REASONS, NICE_REASONS, PRESENTS, REINDEER } from './presents.js';

const MAX_NAME = 60;
const HEADERS = {
  'access-control-allow-origin': '*',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  vary: 'accept, user-agent',
};

// Link previews want the page, but their bots often accept anything, as curl does.
const PREVIEW_BOT = /bot\b|facebookexternalhit|whatsapp|slack|embedly|skypeuripreview/i;

const ENDPOINTS = {
  '/presents': 'A surprise present. Add ?name=You, if you dare.',
  '/{present}': 'Ask for something specific, like /milk or /socks.',
  '/workshop': 'Everything in stock.',
  '/naughty-or-nice/{name}': "Check Santa's list.",
  '/reindeer': 'How the team is doing. Also /reindeer/{name}.',
  '/sleeps': 'Sleeps until Christmas (UTC).',
  '/coffee': 'Do not ask Santa for coffee.',
};

// Creates a handler from a web-standard Request to a Response. The rate limit
// lives in memory, so when several copies run, each one counts for itself.
// `analytics` adds Vercel Web Analytics to the pages.
export function createHandler({ random = Math.random, now = () => new Date(), limit = 60, analytics = false } = {}) {
  const pick = (list) => list[Math.floor(random() * list.length)];
  let visitors = new Map();
  let minute = 0;

  function tooMany(ip) {
    const current = Math.floor(now().getTime() / 60_000);
    if (current !== minute) [minute, visitors] = [current, new Map()];
    const visits = (visitors.get(ip) ?? 0) + 1;
    visitors.set(ip, visits);
    return visits > limit;
  }

  function give(present, name) {
    if (name && !isNice(name)) {
      const { emoji, points } = PRESENTS.coal;
      const reply = `${name}, you're on the naughty list. Here is some coal.`;
      return { present: 'coal', emoji, to: name, message: reply, nice_points: points };
    }
    const { emoji, points, says } = PRESENTS[present];
    return { present, emoji, ...(name && { to: name }), message: pick(says), nice_points: points };
  }

  function verdict(name) {
    const nice = isNice(name);
    const reasons = nice ? NICE_REASONS : NAUGHTY_REASONS;
    const reason = reasons[Math.floor(hashName(name) / 5) % reasons.length];
    return { name, verdict: nice ? 'nice' : 'naughty', message: `${name} is ${nice ? 'nice' : 'naughty'}. ${reason}` };
  }

  // Returns [status, body, extra headers].
  function route(path, query) {
    let parts;
    try {
      parts = path.split('/').filter(Boolean).map((part) => decodeURIComponent(part).trim());
    } catch {
      return [400, { error: 'The elves cannot read that handwriting. Check the % signs in your URL.' }];
    }
    const [first = '', second] = parts;
    const place = first.toLowerCase();
    const name = (place === 'naughty-or-nice' && second) || (query.get('name') ?? '').trim();
    if ([...name].length > MAX_NAME) {
      return [400, { error: `That name won't fit on the gift tag (${MAX_NAME} characters at most).` }];
    }
    const lost = (message) => [404, { error: message, try: Object.keys(ENDPOINTS) }];

    if (parts.length > 2 || (second !== undefined && !['naughty-or-nice', 'reindeer'].includes(place))) {
      return lost('The sleigh took a wrong turn. There is no house at this address.');
    }
    switch (place) {
      case '':
        return [200, { message: 'Ho ho ho! Welcome to the North Pole.', endpoints: ENDPOINTS }];
      case 'presents':
        return [200, give(pick(Object.keys(PRESENTS).filter((p) => p !== 'coal')), name)];
      case 'workshop':
        return [200, { message: `In stock: ${Object.keys(PRESENTS).join(', ')}.`, presents: Object.keys(PRESENTS) }];
      case 'naughty-or-nice':
        if (!name) return [400, { error: 'Whose name should Santa look up? Try /naughty-or-nice/Tim.' }];
        return [200, verdict(name)];
      case 'reindeer': {
        if (!second) return [200, { message: `On call: ${Object.keys(REINDEER).join(', ')}.`, reindeer: REINDEER }];
        const deer = second.toLowerCase();
        if (Object.hasOwn(REINDEER, deer)) return [200, { reindeer: deer, message: REINDEER[deer] }];
        return lost('No reindeer answers to that name.');
      }
      case 'sleeps': {
        const sleeps = sleepsUntilChristmas(now(), { utc: true });
        const message = sleeps ? `${sleeps} ${sleeps === 1 ? 'sleep' : 'sleeps'} until Christmas.` : "It's Christmas! Why are you calling an API?";
        return [200, { sleeps, message }];
      }
      case 'coffee':
        return [418, { error: "I'm a teapot. Full of cocoa. Santa doesn't do coffee." }];
    }
    if (Object.hasOwn(PRESENTS, place)) return [200, give(place, name)];
    const hint = closest(place, Object.keys(PRESENTS));
    return lost(`The elves don't make that.${hint ? ` Did you mean /${hint}?` : ' See /workshop for what they do make.'}`);
  }

  return function handle(request, { ip = 'unknown', path } = {}) {
    const { origin, pathname, searchParams } = new URL(request.url);
    const accept = request.headers.get('accept') ?? '';
    const send = (status, body, headers = {}) => {
      const plain = searchParams.get('format') === 'text' || accept.startsWith('text/plain');
      const text = plain ? `${body.emoji ? `${body.emoji} ` : ''}${body.message ?? body.error}\n` : `${JSON.stringify(body, null, 2)}\n`;
      return new Response(request.method === 'HEAD' ? null : text, {
        status,
        headers: { ...HEADERS, 'content-type': `${plain ? 'text/plain' : 'application/json'}; charset=utf-8`, ...headers },
      });
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: { ...HEADERS, 'access-control-allow-methods': 'GET, HEAD', 'access-control-allow-headers': '*' } });
    }
    if (tooMany(ip)) {
      const seconds = 60 - Math.floor((now().getTime() / 1000) % 60);
      return send(429, { error: 'The elves are on a cocoa break. Try again in a minute.' }, { 'retry-after': String(seconds) });
    }
    if (!['GET', 'HEAD'].includes(request.method)) {
      return send(405, { error: "You can't give presents to Santa. Only GET them." }, { allow: 'GET, HEAD, OPTIONS' });
    }
    const where = path ?? pathname;
    const wantsPage = !searchParams.has('format')
      && (accept.includes('text/html') || PREVIEW_BOT.test(request.headers.get('user-agent') ?? ''));
    const sendPage = (html) => new Response(request.method === 'HEAD' ? null : html, {
      // Verdict URLs contain names, so other pages only get to see the origin.
      headers: { ...HEADERS, 'content-type': 'text/html; charset=utf-8', 'referrer-policy': 'strict-origin' },
    });
    if (wantsPage && where === '/') return sendPage(homePage(origin, { analytics }));
    const reply = route(where, searchParams);
    if (wantsPage && reply[1].verdict) return sendPage(verdictPage(origin, reply[1], { analytics }));
    return send(...reply);
  };
}
