// Each kind of mistake is reported by the reindeer best suited to the job.
const REINDEER = {
  syntax: ['Rudolph', 'My nose lit up over this line.'],
  letter: ['Dasher', "I can't deliver a letter that isn't written properly."],
  name: ['Comet', 'I searched the whole sky and could not find it.'],
  type: ['Vixen', 'Those two things do not belong in the same stocking.'],
  range: ['Dancer', 'I stepped right off the edge of the roof.'],
  math: ['Blitzen', 'Even flying reindeer obey arithmetic.'],
  depth: ['Donner', 'We have been down this chimney too many times.'],
  coal: ['Santa', 'Somebody left coal in this program.'],
};

export class KringleError extends Error {
  constructor(kind, message, pos = {}, extra = {}) {
    super(message);
    this.name = 'KringleError';
    this.kind = kind;
    this.line = pos.line;
    this.col = pos.col;
    this.incomplete = extra.incomplete ?? false; // the source ended mid-block
    this.value = extra.value ?? message; // what `krampus` receives
  }

  format(source = '', file = 'letter') {
    const [who, quip] = REINDEER[this.kind];
    const out = [`${who} says: "${quip}"`, '', `  ${this.message}`];
    const text = source.split(/\r?\n/)[this.line - 1];
    if (text !== undefined) {
      const gutter = `  ${this.line} | `;
      // Keep tabs so that the caret lines up under the source.
      const pad = text.slice(0, this.col - 1).replace(/[^\t]/g, ' ');
      out.push('', `  ${file}:${this.line}:${this.col}`, gutter + text);
      out.push(' '.repeat(gutter.length) + pad + '^');
    }
    return out.join('\n');
  }
}

export function closest(word, candidates) {
  let best = null;
  let bestDistance = Math.min(3, Math.floor(word.length / 2) + 1);
  for (const c of candidates) {
    const d = distance(word.toLowerCase(), c.toLowerCase());
    if (d < bestDistance) [best, bestDistance] = [c, d];
  }
  return best;
}

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    }
    row = next;
  }
  return row[b.length];
}
