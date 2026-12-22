import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { sleepsUntilChristmas } from '../src/builtins.js';
import { KringleError, judge, parse, run } from '../src/index.js';

const letter = (body) => `Dear Santa,\n${body}\nLove, Tester`;
function output(body, options = {}) {
  const lines = [];
  run(letter(body), { print: (line) => lines.push(line), ...options });
  return lines;
}
const root = fileURLToPath(new URL('..', import.meta.url));
const cli = (args, input = '') =>
  spawnSync(process.execPath, ['bin/kringle.js', ...args], { cwd: root, input, encoding: 'utf8' });

function evaluates(cases) {
  for (const [source, expected] of cases) assert.deepEqual(output(`ho ho ho ${source}`), [expected], source);
}
function fails(cases) {
  for (const [body, kind, message] of cases) {
    assert.throws(() => output(body), (error) => {
      assert.ok(error instanceof KringleError, `${body}: ${error.stack}`);
      assert.equal(error.kind, kind, body);
      assert.match(error.message, message);
      return true;
    }, body);
  }
}

test('expressions', () => {
  evaluates([
    ['1 + 2 * 3', '7'],
    ['(1 + 2) * 3', '9'],
    ['10 - 3 - 2', '5'],
    ['-2 * -3', '6'],
    ['7 / 2', '3.5'],
    ['3 > 2', 'nice'],
    ['not 1 == 1', 'naughty'],
    ['not naughty and nice', 'nice'],
    ['naughty and 1 / 0 == 1', 'naughty'],
    ['"a" < "b"', 'nice'],
    ['"x" + 1 + nothing', 'x1nothing'],
    ['[1, "a"] + [nice]', '[1, "a", nice]'],
    ['[1, [2]] == [1, [2]]', 'nice'],
    ['[[1, 2], [3]][0][1]', '2'],
    ['"tree"[0]', 't'],
    ['"say \\"ho\\""', 'say "ho"'],
  ]);
});

test('HO HO HO is as loud as you like, and prints a blank line on its own', () => {
  assert.deepEqual(output('HO HO HO "hi"\nho Ho hO'), ['hi', '']);
});

test('check, check twice and otherwise', () => {
  const body = `visit each n on [1, 2, 3]
    check n == 1
      ho ho ho "one"
    check twice n == 2
      check nice
        ho ho ho "two"
      all is calm
    otherwise
      ho ho ho "many"
    all is calm
  all is calm`;
  assert.deepEqual(output(body), ['one', 'two', 'many']);
});

test('a nested check can come first, last, or be followed by more', () => {
  const body = `check nice
      check naughty
        ho ho ho "no"
      all is calm
      ho ho ho "after"
    otherwise
      ho ho ho "no"
    all is calm`;
  assert.deepEqual(output(body), ['after']);
});

test('loops can be left early or skipped along', () => {
  const body = `wrap n with 0
    dash while nice
      swap n for n + 1
      check n == 2
        next house
      all is calm
      check n > 3
        up the chimney
      all is calm
      ho ho ho n
    all is calm`;
  assert.deepEqual(output(body), ['1', '3']);
});

test('elves recurse, close over gifts, and deliver from inside loops', () => {
  const body = `elf fact(n)
      check n < 2
        deliver 1
      all is calm
      deliver n * fact(n - 1)
    all is calm
    elf counter()
      wrap n with 0
      elf tick()
        swap n for n + 1
        deliver n
      all is calm
      deliver tick
    all is calm
    elf first(list)
      visit each item on list
        deliver item
      all is calm
    all is calm
    wrap tick with counter()
    tick()
    ho ho ho [fact(5), tick(), first([7, 8]), first([])]`;
  assert.deepEqual(output(body), ['[120, 2, 7, nothing]']);
});

test('lists can be changed in place', () => {
  const body = `wrap sack with [1, 2]
    stuff(sack, 3)
    swap sack[0] for unstuff(sack)
    ho ho ho sack
    stuff(sack, sack)
    ho ho ho sack`;
  assert.deepEqual(output(body), ['[3, 2]', '[3, 2, [...]]']);
});

test('krampus catches coal and accidents alike', () => {
  const body = `be good
      coal [1, 2]
    krampus lump
      ho ho ho lump[1]
    all is calm
    be good
      ho ho ho 1 / 0
    krampus why
      ho ho ho why
    all is calm`;
  assert.deepEqual(output(body), ['2', "You can't share presents between zero children."]);
});

test('built-in elves', () => {
  evaluates([
    ['size("noël")', '4'],
    ['count(3, 1)', '[3, 2, 1]'],
    ['floor(-1.5)', '-2'],
    ['number(" 42 ") + 1', '43'],
    ['size(text(100))', '3'],
    ['size(reindeer())', '9'],
    ['naughty_or_nice("Santa")', 'nice'],
    ['naughty_or_nice("Krampus")', 'naughty'],
  ]);
  assert.deepEqual(output('ho ho ho surprise(1, 6)', { random: () => 0.999 }), ['6']);
  assert.deepEqual(output('ho ho ho ask("?")', { ask: (q) => q + '!' }), ['?!']);
});

test('sleeps until Christmas', () => {
  assert.equal(sleepsUntilChristmas(new Date(2025, 11, 24, 23, 59)), 1);
  assert.equal(sleepsUntilChristmas(new Date(2025, 11, 25)), 0);
  assert.equal(sleepsUntilChristmas(new Date(2025, 11, 26)), 364);
});

test('letters need manners', () => {
  assert.throws(() => run('ho ho ho 1'), /begin with "Dear Santa,"/);
  assert.throws(() => run('Dear Santa,\nho ho ho 1'), /needs a sign-off/);
  assert.throws(() => run('Dear Santa,\nLove,'), /forgot to write your name/);
  assert.throws(() => run('Dear Santa,\nLove, T\nho ho ho 1'), /Nothing but a P\.S\./);
  assert.equal(parse('dear santa,\nlove, Zoë (age 7)\nP.S. hi').author, 'Zoë (age 7)');
});

test('syntax errors', () => {
  fails([
    ['ho ho "hi"', 'syntax', /That's 2 "ho"/],
    ['ho ho ho "hi', 'syntax', /closing ribbon/],
    ['wrpa x with 1', 'syntax', /Did you mean "wrap"/],
    ['wrap elf with 1', 'syntax', /reserved by the North Pole/],
    ['x = 1', 'syntax', /wrap x with 1/],
    ['up the chimney', 'syntax', /no loop/],
    ['deliver 1', 'syntax', /Only an elf/],
    ['check nice\nho ho ho 1', 'syntax', /"check" on line 2 never finds peace/],
    ['be good\nall is calm', 'syntax', /needs a "krampus"/],
    ['swap 1 for 2', 'syntax', /only swap a gift/],
    ['ho ho ho (1', 'syntax', /Expected "\)"/],
  ]);
});

test('runtime errors', () => {
  fails([
    ['wrap cookies with 1\nho ho ho cookeis', 'name', /Did you mean "cookies"/],
    ['wrap x with 1\nwrap x with 2', 'name', /already wrapped/],
    ['swap size for 1', 'name', /Santa's own elves/],
    ['ho ho ho 1 - "a"', 'type', /between a number and text/],
    ['check 1\nall is calm', 'type', /nice or naughty, but it is a number/],
    ['ho ho ho [1][1]', 'range', /from 0 to 0/],
    ['ho ho ho [][0]', 'range', /empty/],
    ['size()', 'type', /wants 1/],
    ['nothing()', 'type', /Only elves/],
    ['elf f()\ndeliver f()\nall is calm\nf()', 'depth', /too deeply/],
    ['coal "oops"', 'coal', /oops/],
    ['count(0, 1000000000)', 'range', /count past/],
  ]);
});

test('errors point at the right place', () => {
  const source = letter('  ho ho ho 1 / 0');
  assert.throws(() => run(source), (error) => {
    const text = error.format(source, 'x.xmas');
    assert.match(text, /^Blitzen says/);
    assert.ok(text.endsWith('x.xmas:2:14\n  2 |   ho ho ho 1 / 0\n                   ^'), text);
    return true;
  });
});

test('the judge', () => {
  const verdict = (body) => judge(parse(letter(body)));
  assert.equal(verdict('ho ho ho 1').nice, false);
  assert.equal(verdict('please ho ho ho 1\nho ho ho 2').score, 70);
  assert.equal(verdict('please ho ho ho 1').score, 40);
  const unused = verdict('please wrap a with 1\nswap a for 2\nwrap b with 1\nho ho ho b');
  assert.deepEqual(unused.reasons.map((r) => r.points), [20, -15]);
});

test('every example runs, and is on the nice list', () => {
  for (const file of readdirSync(new URL('../examples', import.meta.url))) {
    const result = cli([`examples/${file}`], 'Santa\n');
    assert.equal(result.status, 0, `${file}: ${result.stderr}`);
    assert.equal(cli(['judge', `examples/${file}`]).status, 0, `${file} is naughty`);
  }
});

test('command line', () => {
  assert.equal(cli(['examples/hello.xmas']).stdout, 'Merry Christmas, world!\n');
  assert.match(cli(['examples/the-list.xmas'], 'Krampus').stdout, /Krampus is naughty/);
  assert.equal(cli(['missing.xmas']).status, 2);
  assert.match(cli(['--help']).stdout, /letter to Santa/);
});

test('the REPL keeps gifts, reads blocks and recovers from mistakes', () => {
  const { stdout, stderr, status } = cli([], 'wrap x with 20\noops\ncheck nice\nswap x for x + 1\nall is calm\nx * 2\nLove, Timmy\n');
  assert.equal(status, 0);
  assert.match(stderr, /Nobody has wrapped a gift called "oops"/);
  assert.match(stdout, /42/);
  assert.match(stdout, /Merry Christmas, Timmy!/);
});
