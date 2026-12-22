import { KringleError, closest } from './errors.js';
import { RESERVED, lex } from './lexer.js';

// Binary operators, loosest first. Each level is left-associative.
const LEVELS = [
  ['or'], ['and'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%'],
];

// With { letter: false } (used by the REPL) the greeting and sign-off are optional.
export function parse(source, { letter = true } = {}) {
  const { tokens, comments } = lex(source);
  const stats = { statements: 0, pleases: 0, comments, wrapped: [], catches: 0 };
  let at = 0;
  let loops = 0;
  let elves = 0;
  const uses = []; // every gift the program reads, for the judge

  const peek = () => tokens[at];
  const advance = () => tokens[at++];
  const is = (type, value) => peek().type === type && (value === undefined || peek().value === value);
  const take = (type, value) => (is(type, value) ? advance() : null);
  const show = (t) => (t.type === 'newline' ? 'the end of the line' : t.type === 'end' ? t.value : `"${t.value}"`);

  function fail(message, token = peek(), kind = 'syntax') {
    throw new KringleError(kind, message, token, { incomplete: token.type === 'end' });
  }
  const expect = (type, value, message) => take(type, value) ?? fail(`${message}, but found ${show(peek())}.`);

  function word(value, phrase) {
    if (String(peek().value).toLowerCase() !== value) fail(`Expected "${phrase}", but found ${show(peek())}.`);
    advance();
  }
  function endLine() {
    if (is('end')) return;
    expect('newline', undefined, 'Expected this line to end here');
  }
  function skipLines() {
    while (take('newline'));
  }
  function name(what) {
    if (is('keyword')) fail(`"${peek().value}" is reserved by the North Pole and can't name ${what}.`);
    return expect('name', undefined, `Expected a name for ${what}`);
  }

  function program() {
    skipLines();
    if (!take('greeting') && letter) {
      fail('Every program must begin with "Dear Santa,". Where are your manners?', peek(), 'letter');
    }
    const body = [];
    skipLines();
    while (!is('end') && !is('signoff')) {
      body.push(statement());
      skipLines();
    }
    const signoff = take('signoff');
    if (!signoff && letter) {
      fail('Your letter needs a sign-off, like "Love, Timmy". Santa must know who to thank.', peek(), 'letter');
    }
    if (signoff && !signoff.value && letter) fail('You forgot to write your name after "Love,".', signoff, 'letter');
    skipLines();
    if (!is('end')) fail('Nothing but a P.S. may follow your sign-off.', peek(), 'letter');
    return { body, author: signoff ? signoff.value : null, stats };
  }

  // Reads statements until a keyword in `stops`; the caller consumes it.
  function block(opener, stops = ['all']) {
    endLine();
    const body = [];
    for (skipLines(); ; skipLines()) {
      if (is('keyword') && (stops.includes(peek().value) || stops.includes(phrase()))) return body;
      if (is('end') || is('signoff')) {
        const { line } = opener;
        throw new KringleError('syntax', `The "${opener.value}" on line ${line} never finds peace. Close it with "all is calm".`, opener, { incomplete: is('end') });
      }
      body.push(statement());
    }
  }
  const phrase = () => `${peek().value} ${tokens[at + 1].value}`;
  function calm() {
    word('all', 'all is calm');
    word('is', 'all is calm');
    word('calm', 'all is calm');
  }
  function loopBody(opener) {
    loops++;
    const body = block(opener);
    loops--;
    calm();
    return body;
  }

  function statement() {
    stats.statements++;
    if (take('keyword', 'please')) stats.pleases++;
    const token = peek();
    const make = (type, fields = {}) => ({ type, line: token.line, col: token.col, ...fields });
    const node = token.type === 'keyword' && STATEMENTS[token.value]
      ? (advance(), STATEMENTS[token.value](token, make))
      : make('expression', { value: startExpression(token) });
    endLine();
    return node;
  }

  function startExpression(token) {
    if (token.type === 'keyword' && !['not', 'nice', 'naughty', 'nothing'].includes(token.value)) {
      fail(`"${token.value}" can't start a line here.`);
    }
    const value = expression();
    // `wrpa x with 1` parses as the lone name `wrpa`, so check for typos.
    if (value.type === 'name' && !is('newline') && !is('end')) {
      const hint = closest(value.name, RESERVED);
      fail(`Santa can't make sense of "${value.name}".${hint ? ` Did you mean "${hint}"?` : ''}`, token);
    }
    return value;
  }

  const STATEMENTS = {
    ho(token, make) {
      let count = 1;
      while (take('keyword', 'ho')) count++;
      if (count !== 3) fail(`That's ${count} "ho", but Santa always says exactly three.`, token);
      return make('print', { value: is('newline') || is('end') ? null : expression() });
    },
    wrap(_, make) {
      const id = name('a gift');
      expect('keyword', 'with', 'Expected "with" (as in "wrap cookies with 12")');
      stats.wrapped.push({ name: id.value, line: id.line });
      return make('wrap', { name: id.value, value: expression() });
    },
    swap(token, make) {
      const target = postfix();
      if (target.type !== 'name' && target.type !== 'index') fail('You can only swap a gift or an item in a list.', target);
      // Swapping a gift isn't the same as using it.
      if (target.type === 'name') uses.pop();
      expect('keyword', 'for', 'Expected "for" (as in "swap cookies for 11")');
      return make('swap', { target, value: expression() });
    },
    check(token, make) {
      const stops = ['check twice', 'otherwise', 'all'];
      const branches = [];
      do branches.push({ test: expression(), body: block(token, stops) });
      while (take('keyword', 'check') && advance()); // skips over "check twice"
      const otherwise = take('keyword', 'otherwise') ? block(token) : [];
      calm();
      return make('check', { branches, otherwise });
    },
    dash(token, make) {
      word('while', 'dash while');
      return make('while', { test: expression(), body: loopBody(token) });
    },
    visit(token, make) {
      word('each', 'visit each');
      const id = name('each visit');
      expect('keyword', 'on', 'Expected "on" (as in "visit each child on list")');
      return make('each', { name: id.value, list: expression(), body: loopBody(token) });
    },
    up(token, make) {
      word('the', 'up the chimney');
      word('chimney', 'up the chimney');
      if (!loops) fail('There is no loop here to escape from.', token);
      return make('break');
    },
    next(token, make) {
      word('house', 'next house');
      if (!loops) fail('There is no loop here, so there is no next house.', token);
      return make('continue');
    },
    elf(token, make) {
      const id = name('an elf');
      expect('symbol', '(', 'Expected "(" after the elf\'s name');
      const params = [];
      while (!is('symbol', ')')) {
        const param = name('a parameter');
        if (params.includes(param.value)) fail(`This elf already has a parameter called "${param.value}".`, param);
        params.push(param.value);
        if (!take('symbol', ',')) break;
      }
      expect('symbol', ')', 'Expected ")" after the parameters');
      const outerLoops = loops;
      loops = 0;
      elves++;
      const body = block(token);
      elves--;
      loops = outerLoops;
      calm();
      return make('elf', { name: id.value, params, body });
    },
    deliver(token, make) {
      if (!elves) fail('Only an elf can deliver.', token);
      return make('deliver', { value: is('newline') || is('end') ? null : expression() });
    },
    coal(_, make) {
      return make('coal', { value: expression() });
    },
    be(token, make) {
      word('good', 'be good');
      const body = block(token, ['krampus', 'all']);
      if (!is('keyword', 'krampus')) fail('"be good" needs a "krampus" section, in case someone isn\'t.');
      const opener = advance();
      const id = take('name');
      stats.catches++;
      const rescue = block(opener);
      calm();
      return make('try', { body, name: id?.value ?? null, rescue });
    },
  };

  function expression(level = 0) {
    if (level === LEVELS.length) return unary();
    let left = expression(level + 1);
    while ((is('symbol') || is('keyword')) && LEVELS[level].includes(peek().value)) {
      const op = advance();
      left = { type: 'binary', op: op.value, left, right: expression(level + 1), line: op.line, col: op.col };
    }
    return left;
  }

  function unary() {
    const op = take('symbol', '-') ?? take('keyword', 'not');
    if (!op) return postfix();
    // `not` binds looser than comparison, so `not a == b` means `not (a == b)`.
    const value = op.value === 'not' ? expression(2) : unary();
    return { type: 'unary', op: op.value, value, line: op.line, col: op.col };
  }

  function postfix() {
    let node = primary();
    for (;;) {
      const token = peek();
      if (take('symbol', '(')) node = { type: 'call', callee: node, args: items(')'), line: token.line, col: token.col };
      else if (take('symbol', '[')) {
        const index = expression();
        expect('symbol', ']', 'Expected "]"');
        node = { type: 'index', object: node, index, line: token.line, col: token.col };
      } else return node;
    }
  }

  function items(close) {
    const list = [];
    while (!is('symbol', close)) {
      list.push(expression());
      if (!take('symbol', ',')) break;
    }
    expect('symbol', close, `Expected "${close}"`);
    return list;
  }

  function primary() {
    const token = peek();
    const { line, col } = token;
    if (take('number') || take('string')) return { type: 'literal', value: token.value, line, col };
    if (take('keyword', 'nice')) return { type: 'literal', value: true, line, col };
    if (take('keyword', 'naughty')) return { type: 'literal', value: false, line, col };
    if (take('keyword', 'nothing')) return { type: 'literal', value: null, line, col };
    if (take('name')) {
      uses.push(token.value);
      return { type: 'name', name: token.value, line, col };
    }
    if (take('symbol', '(')) {
      const inner = expression();
      expect('symbol', ')', 'Expected ")"');
      return inner;
    }
    if (take('symbol', '[')) return { type: 'list', items: items(']'), line, col };
    return fail(`Expected a value, but found ${show(token)}.`);
  }

  const result = program();
  stats.used = new Set(uses);
  return result;
}
