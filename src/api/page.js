// The pages browsers and link previews get. Everyone else gets JSON.
const REPO = 'https://github.com/tigerHo69/kringle';
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (text) => text.replace(/[&<>"']/g, (char) => ENTITIES[char]);

const STYLE = `
  * { box-sizing: border-box; }
  body { margin: 0; padding: 3rem 1.25rem; background: #12352a; color: #f7f1e3; font: 1.1rem/1.5 Georgia, serif; }
  main { max-width: 40rem; margin: auto; }
  h1 { margin: 0; font-size: 3rem; line-height: 1.1; }
  label { display: block; margin: 2rem 0 .4rem; }
  input, button { font: inherit; border-radius: .4rem; padding: .5rem .9rem; }
  input { width: 100%; border: 0; background: #f7f1e3; color: #12352a; }
  .buttons { display: flex; flex-wrap: wrap; gap: .6rem; margin: 1rem 0 2rem; }
  button { border: 0; background: #b3262e; color: #fff; cursor: pointer; }
  button:hover { background: #ca343d; }
  :focus-visible { outline: 3px solid #f2c14e; outline-offset: 2px; }
  #tag { background: #f7f1e3; color: #12352a; border-radius: .4rem; padding: 1.25rem; min-height: 9rem; }
  #message { margin: 0 0 1rem; font-size: 1.4rem; }
  code { font: .9rem/1.4 ui-monospace, monospace; overflow-wrap: anywhere; }
  a { color: #f2c14e; }
  #tag a { color: #b3262e; }
  .list { background: #f7f1e3; color: #12352a; border-radius: .4rem; padding: 2rem 1.5rem; text-align: center; }
  .list h1 { font-size: 2.2rem; overflow-wrap: anywhere; }
  .list p { margin: 0; font-size: 1.3rem; }
  .stamp { display: inline-block; margin: 1.5rem 0; padding: .2rem 1.2rem; border: .35rem solid; border-radius: .5rem; font-size: clamp(1.8rem, 9vw, 3.2rem); font-weight: bold; letter-spacing: .08em; transform: rotate(-5deg); }
  .nice .stamp { color: #1d7a4f; }
  .naughty .stamp { color: #b3262e; }
  form { display: flex; gap: .6rem; }
  form input { flex: 1; min-width: 0; }
`;

// Verdict URLs contain names, so they are removed before anything is sent.
const ANALYTICS = `<script>
  window.va = function () { (window.vaq = window.vaq || []).push(arguments); };
  window.va('beforeSend', (event) => {
    const { origin, pathname } = new URL(event.url);
    const path = pathname.startsWith('/naughty-or-nice') ? '/naughty-or-nice/[name]' : pathname;
    return { ...event, url: origin + path };
  });
</script>
<script defer src="/_vercel/insights/script.js"></script>
`;

// Everything passed in must already be escaped, except for the body.
function layout({ title, description, url, image, icon, head = '', body, analytics }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Kringle">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="640">
<meta name="twitter:card" content="summary_large_image">
${head}<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>${icon}</text></svg>">
<style>${STYLE}</style>
</head>
<body>
${body}${analytics ? ANALYTICS : ''}</body>
</html>
`;
}

export function homePage(origin, { analytics = false } = {}) {
  return layout({
    title: 'Kringle: ping Santa for presents',
    description: 'A small Christmas API. No key, no sign-up, some coal.',
    url: `${escape(origin)}/`,
    image: `${escape(origin)}/cards/home.png`,
    icon: '🎁',
    body: HOME,
    analytics,
  });
}

export function verdictPage(origin, { name, verdict, message }, { analytics = false } = {}) {
  const nice = verdict === 'nice';
  const url = escape(`${origin}/naughty-or-nice/${encodeURIComponent(name)}`);
  const reason = escape(message.slice(message.indexOf('. ', name.length) + 2));
  return layout({
    title: `${escape(name)} is ${nice ? 'on the NICE list' : 'on the NAUGHTY list'}`,
    description: `${reason} Which list are you on?`,
    url,
    image: `${escape(origin)}/cards/${verdict}.png`,
    icon: nice ? '🎁' : '🪨',
    // People's names don't belong in search results.
    head: '<meta name="robots" content="noindex">\n',
    body: `<main>
  <div class="list ${verdict}">
    <h1>${escape(name)}</h1>
    <div class="stamp">${verdict.toUpperCase()}</div>
    <p>${reason}</p>
  </div>
  <div class="buttons"><button id="share" data-url="${url}">Share this verdict</button></div>
  <label for="name">Look up someone else</label>
  <form action="/naughty-or-nice"><input id="name" name="name" maxlength="60" autocomplete="off" required><button>Check the list</button></form>
  <p><a href="/">Ask Santa for presents</a> &middot; <a href="${REPO}">Star it on GitHub</a></p>
</main>
<script>
  document.getElementById('share').addEventListener('click', async ({ target }) => {
    const { url } = target.dataset;
    try {
      if (navigator.share) await navigator.share({ title: document.title, url });
      else {
        await navigator.clipboard.writeText(url);
        target.textContent = 'Link copied';
      }
    } catch (error) {
      if (error.name !== 'AbortError') prompt('Copy this link:', url);
    }
  });
</script>
`,
    analytics,
  });
}

const HOME = `<main>
  <h1>Ping Santa for presents</h1>
  <p>A small Christmas API. No key, no sign-up, some coal.</p>
  <label for="name">Your name, if you want Santa to check the list first</label>
  <input id="name" maxlength="60" autocomplete="off" placeholder="Tim">
  <div class="buttons">
    <button data-path="/presents">Surprise me</button>
    <button data-path="/milk">Milk</button>
    <button data-path="/socks">Socks</button>
    <button data-path="/cookies">Cookies</button>
    <button data-path="/reindeer/rudolph">Rudolph</button>
    <button data-path="/coffee">Coffee</button>
    <button data-path="/naughty-or-nice">Am I naughty?</button>
  </div>
  <div id="tag" aria-live="polite"><p id="message">Pick something.</p><code id="curl"></code><p id="share" hidden><a>Share this verdict</a></p></div>
  <p><a href="/?format=json">All endpoints</a> &middot; <a href="${REPO}">Star it or add a present on GitHub</a></p>
</main>
<script>
  const byId = (id) => document.getElementById(id);
  document.querySelector('.buttons').addEventListener('click', async ({ target }) => {
    if (!target.dataset.path) return;
    const url = new URL(target.dataset.path, location.origin);
    const name = byId('name').value.trim();
    if (name && !/reindeer|coffee/.test(url.pathname)) url.searchParams.set('name', name);
    byId('curl').textContent = "curl '" + url.href.replaceAll("'", '%27') + "'";
    byId('share').hidden = true;
    try {
      const reply = await (await fetch(url)).json();
      byId('message').textContent = (reply.emoji ? reply.emoji + ' ' : '') + (reply.message || reply.error);
      if (reply.verdict) {
        byId('share').hidden = false;
        byId('share').firstChild.href = '/naughty-or-nice/' + encodeURIComponent(reply.name);
      }
    } catch {
      byId('message').textContent = 'The sleigh is stuck in the snow. Try again.';
    }
  });
</script>
`;
