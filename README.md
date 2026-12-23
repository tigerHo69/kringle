# Kringle 🎁

A small Christmas API. Ping it for presents, milk, socks and your
naughty-or-nice verdict. No key, no sign-up, no dependencies, some coal.

**Try it: <https://kringle-kappa.vercel.app>**, or
[find out which list Tim is on](https://kringle-kappa.vercel.app/naughty-or-nice/Tim).

![Asking Santa for milk, socks and coffee, then finding out that Tim is naughty](docs/demo.gif)

```console
$ curl https://kringle-kappa.vercel.app/milk
{
  "present": "milk",
  "emoji": "🥛",
  "message": "Still cold. You have done this before.",
  "nice_points": 5
}

$ curl "https://kringle-kappa.vercel.app/socks?format=text"
🧦 One left sock. The right one ships in January.
```

## Run your own

You need Node.js 20 or newer. There is nothing to install.

```sh
git clone https://github.com/tigerHo69/kringle.git
cd kringle
npm start
```

Santa listens on port 2512 (set `PORT` to change it). Open
<http://localhost:2512> in a browser for a page with buttons.

## Endpoints

| Request | What you get |
|---|---|
| `GET /presents` | A surprise present |
| `GET /milk`, `/socks`, `/cookies`, ... | That present |
| `GET /workshop` | Everything in stock |
| `GET /naughty-or-nice/Alice` | Alice's verdict, and the reason |
| `GET /reindeer` and `/reindeer/rudolph` | Reindeer status reports |
| `GET /sleeps` | Sleeps until Christmas (UTC) |
| `GET /coffee` | `418 I'm a teapot` |

- Add `?name=Alice` to any present and Santa checks the list first. Naughty
  names get coal. The list is a hash of the name, so a verdict never changes,
  and about one name in five is naughty. Kringle doesn't store names, but
  they're part of the URL, so the host may log them briefly.
- Open a verdict in a browser, or paste its link into a chat, and you get a
  page with a preview card. Add `?format=json` to get JSON there too.
- Add `?format=text`, or send `Accept: text/plain`, for plain text.
- Each visitor gets 60 requests a minute. The count is kept in memory, so on
  serverless hosts it is a speed bump and not a guarantee.
- The live site counts page views with Vercel Web Analytics, with names removed
  first. Your own copy doesn't, unless you deploy it to Vercel and turn
  analytics on there.

## Add a present

Contributions are welcome, and most are one entry in
[`src/api/presents.js`](src/api/presents.js):

```js
scarf: {
  emoji: '🧣',
  points: 3,
  says: ['Four metres long. The elves got carried away.'],
},
```

That gives you `GET /scarf`. The reindeer and the naughty and nice reasons are
in the same file. Run `npm test`, then open a pull request. Keep jokes
suitable for all ages.

## Bonus: the Kringle language

The repo also contains a programming language in which every program is a
letter to Santa, true and false are `nice` and `naughty`, and `check twice`
means "else if".

```
Dear Santa,

  please visit each name on ["Santa", "Krampus"]
    check naughty_or_nice(name)
      ho ho ho name + " gets a present"
    otherwise
      ho ho ho name + " gets coal"
    all is calm
  all is calm

Love, Timmy

P.S. This is a comment.
```

```sh
node bin/kringle.js                             # interactive
node bin/kringle.js examples/twelve-days.xmas   # run a letter
node bin/kringle.js judge examples/hello.xmas   # is your code nice?
```

| Kringle | Meaning |
|---|---|
| `wrap x with 1` / `swap x for 2` | Declare / assign |
| `ho ho ho x` | Print |
| `check` / `check twice` / `otherwise` | If / else if / else |
| `dash while x` / `visit each a on list` | Loops |
| `up the chimney` / `next house` | Break / continue |
| `elf add(a, b)` / `deliver a + b` | Function / return |
| `be good` / `krampus why` / `coal "oops"` | Try / catch / throw |
| `all is calm` | End of a block |
| `please` | Optional before any statement, but the judge notices |

The built-in elves are `size`, `stuff`, `unstuff`, `count`, `floor`, `text`,
`number`, `surprise`, `ask`, `naughty_or_nice`, `reindeer` and `sleeps`. See
[`examples/`](examples) for them in action. The API doesn't run Kringle code.

## License

[MIT](LICENSE)
