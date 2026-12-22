export const isElf = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

export function typeName(value) {
  if (value === null) return 'nothing';
  if (Array.isArray(value)) return 'a list';
  if (isElf(value)) return 'an elf';
  return { number: 'a number', string: 'text', boolean: 'nice or naughty' }[typeof value];
}

export function show(value, quoted = false, parents = []) {
  if (value === null) return 'nothing';
  if (value === true) return 'nice';
  if (value === false) return 'naughty';
  if (typeof value === 'string') return quoted ? JSON.stringify(value) : value;
  if (Array.isArray(value)) {
    if (parents.includes(value)) return '[...]'; // a list inside itself
    return `[${value.map((item) => show(item, true, [...parents, value])).join(', ')}]`;
  }
  if (isElf(value)) return `<elf ${value.name}>`;
  return String(value);
}

export function equal(a, b) {
  if (a === b) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  return a.every((item, i) => equal(item, b[i]));
}
