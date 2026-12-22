import { show, typeName } from './values.js';

const REINDEER = ['Dasher', 'Dancer', 'Prancer', 'Vixen', 'Comet', 'Cupid', 'Donner', 'Blitzen', 'Rudolph'];
const MAX_COUNT = 1_000_000;

// Santa's list is deterministic: the same name always gets the same answer,
// and about four in five people are nice.
export function isNice(name) {
  const key = name.trim().toLowerCase();
  if (/\b(santa|claus|rudolph)\b/.test(key)) return true;
  if (/\b(krampus|scrooge)\b/.test(key)) return false;
  return hashName(name) % 5 !== 0;
}

export function hashName(name) {
  let hash = 2166136261;
  for (const char of name.trim().toLowerCase()) hash = Math.imul(hash ^ char.codePointAt(0), 16777619) >>> 0;
  return hash;
}

export function sleepsUntilChristmas(today = new Date(), { utc = false } = {}) {
  const [year, month, date] = utc
    ? [today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()]
    : [today.getFullYear(), today.getMonth(), today.getDate()];
  const day = Date.UTC(year, month, date);
  let christmas = Date.UTC(year, 11, 25);
  if (day > christmas) christmas = Date.UTC(year + 1, 11, 25);
  return (christmas - day) / 86_400_000;
}

// `ask`, `random` and `now` can be replaced by the host (tests, REPL, embedders).
export function createBuiltins({ ask, random = Math.random, now = () => new Date() } = {}) {
  const elf = (params, native) => ({ params, native });

  const want = (type, value, fail) => {
    const ok = type === 'list' ? Array.isArray(value) : typeof value === type;
    if (!ok) {
      const wanted = { list: 'a list', number: 'a number', string: 'text' }[type];
      fail('type', `This elf wanted ${wanted}, but got ${typeName(value)}.`);
    }
  };
  const whole = (value, fail) => {
    if (!Number.isSafeInteger(value)) fail('type', `This elf wanted a whole number, but got ${show(value, true)}.`);
  };

  return {
    size: elf(['list or text'], ([value], fail) => {
      if (typeof value === 'string') return [...value].length;
      want('list', value, fail);
      return value.length;
    }),
    stuff: elf(['list', 'item'], ([list, item], fail) => {
      want('list', list, fail);
      list.push(item);
      return list;
    }),
    unstuff: elf(['list'], ([list], fail) => {
      want('list', list, fail);
      if (!list.length) fail('range', 'This stocking is already empty.');
      return list.pop();
    }),
    count: elf(['from', 'to'], ([from, to], fail) => {
      whole(from, fail);
      whole(to, fail);
      const length = Math.abs(to - from) + 1;
      if (length > MAX_COUNT) fail('range', `Even Santa won't count past ${MAX_COUNT} at once.`);
      return Array.from({ length }, (_, i) => (from <= to ? from + i : from - i));
    }),
    floor: elf(['number'], ([value], fail) => {
      want('number', value, fail);
      return Math.floor(value);
    }),
    text: elf(['value'], ([value]) => show(value)),
    number: elf(['text'], ([value], fail) => {
      if (typeof value === 'number') return value;
      want('string', value, fail);
      const result = Number(value);
      if (!value.trim() || !Number.isFinite(result)) fail('type', `${show(value, true)} is not a number.`);
      return result;
    }),
    surprise: elf(['from', 'to'], ([from, to], fail) => {
      whole(from, fail);
      whole(to, fail);
      const low = Math.min(from, to);
      return low + Math.floor(random() * (Math.abs(to - from) + 1));
    }),
    ask: elf(['question'], ([question], fail) => {
      if (!ask) fail('type', "Santa can't take questions here. Run your letter from a file instead.");
      return ask(show(question));
    }),
    naughty_or_nice: elf(['name'], ([name], fail) => {
      want('string', name, fail);
      return isNice(name);
    }),
    reindeer: elf([], () => [...REINDEER]),
    sleeps: elf([], () => sleepsUntilChristmas(now())),
  };
}
