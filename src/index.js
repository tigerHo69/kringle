import { createInterpreter } from './interpreter.js';
import { parse } from './parser.js';

export { KringleError } from './errors.js';
export { judge } from './judge.js';
export { createInterpreter, parse };

// Runs a whole letter. Options: print, ask, random, now.
export function run(source, options) {
  const program = parse(source);
  createInterpreter(options).run(program);
  return program;
}
