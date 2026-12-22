import { KringleError } from './errors.js';

// Keywords ignore case (so HO HO HO works); they can't be used as names.
export const RESERVED = new Set([
  'dear', 'love', 'please', 'wrap', 'swap', 'ho', 'check', 'twice', 'otherwise', 'dash', 'visit',
  'elf', 'deliver', 'coal', 'be', 'krampus', 'all', 'up', 'next', 'with', 'for', 'on',
  'and', 'or', 'not', 'nice', 'naughty', 'nothing',
]);

const ESCAPES = { n: '\n', t: '\t', '"': '"', '\\': '\\' };

// Tokens: { type, value, line, col }, where type is one of
// greeting, signoff, keyword, name, number, string, symbol, newline, end.
export function lex(source) {
  const tokens = [];
  const lines = source.split(/\r?\n/);
  let depth = 0; // newlines inside brackets don't end a statement
  let comments = 0;

  lines.forEach((text, index) => {
    const line = index + 1;
    const push = (type, value, i) => tokens.push({ type, value, line, col: i + 1 });
    let i = 0;

    const greeting = /^(\s*)dear\s+santa\s*,/i.exec(text);
    if (greeting) {
      push('greeting', 'Dear Santa,', greeting[1].length);
      i = greeting[0].length;
    }
    const signoff = /^(\s*)love\s*,\s*(.*?)\s*$/i.exec(text);
    if (signoff) {
      push('signoff', signoff[2], signoff[1].length);
      i = text.length;
    }

    while (i < text.length) {
      const rest = text.slice(i);
      let m;
      if ((m = /^\s+/.exec(rest))) {
        i += m[0].length;
      } else if (/^p\.s\./i.test(rest)) {
        comments++;
        break;
      } else if ((m = /^\d+(\.\d+)?/.exec(rest))) {
        push('number', Number(m[0]), i);
        i += m[0].length;
      } else if ((m = /^[\p{L}_][\p{L}\p{M}\p{N}_]*/u.exec(rest))) {
        const lower = m[0].toLowerCase();
        if (RESERVED.has(lower)) push('keyword', lower, i);
        else push('name', m[0], i);
        i += m[0].length;
      } else if (rest[0] === '"') {
        const start = i++;
        let value = '';
        while (i < text.length && text[i] !== '"') {
          if (text[i] !== '\\') {
            value += text[i++];
            continue;
          }
          const escape = ESCAPES[text[i + 1]];
          if (escape === undefined) {
            throw new KringleError('syntax', 'Unknown escape. Try \\n, \\t, \\" or \\\\.', { line, col: i + 1 });
          }
          value += escape;
          i += 2;
        }
        if (i >= text.length) {
          throw new KringleError('syntax', 'This string is missing its closing ribbon (").', { line, col: start + 1 });
        }
        i++;
        push('string', value, start);
      } else if ((m = /^(==|!=|<=|>=|[-+*/%<>()[\],])/.exec(rest))) {
        if ('(['.includes(m[0])) depth++;
        if (')]'.includes(m[0])) depth = Math.max(0, depth - 1);
        push('symbol', m[0], i);
        i += m[0].length;
      } else {
        const char = String.fromCodePoint(rest.codePointAt(0));
        const hint = char === '=' ? ' Use "wrap x with 1" to make a gift, or == to compare.' : '';
        throw new KringleError('syntax', `The elves don't recognise "${char}".${hint}`, { line, col: i + 1 });
      }
    }
    if (depth === 0) push('newline', '\n', text.length);
  });

  tokens.push({ type: 'end', value: 'the end of the letter', line: lines.length, col: lines.at(-1).length + 1 });
  return { tokens, comments };
}
