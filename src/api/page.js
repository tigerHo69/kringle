// The page browsers get at `/`. Everyone else gets JSON.
export const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kringle: ping Santa for presents</title>
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🎁</text></svg>">
<style>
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
</style>
</head>
<body>
<main>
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
  <div id="tag" aria-live="polite"><p id="message">Pick something.</p><code id="curl"></code></div>
  <p><a href="/?format=json">All endpoints</a> &middot; <a href="https://github.com/tigerHo69/kringle">Add a present on GitHub</a></p>
</main>
<script>
  const byId = (id) => document.getElementById(id);
  document.querySelector('.buttons').addEventListener('click', async ({ target }) => {
    if (!target.dataset.path) return;
    const url = new URL(target.dataset.path, location.origin);
    const name = byId('name').value.trim();
    if (name && !/reindeer|coffee/.test(url.pathname)) url.searchParams.set('name', name);
    byId('curl').textContent = "curl '" + url.href.replaceAll("'", '%27') + "'";
    try {
      const reply = await (await fetch(url)).json();
      byId('message').textContent = (reply.emoji ? reply.emoji + ' ' : '') + (reply.message || reply.error);
    } catch {
      byId('message').textContent = 'The sleigh is stuck in the snow. Try again.';
    }
  });
</script>
</body>
</html>
`;
