import { createInterface } from 'node:readline';
import { sleepsUntilChristmas } from './builtins.js';
import { KringleError } from './errors.js';
import { createInterpreter } from './interpreter.js';
import { parse } from './parser.js';
import { show } from './values.js';

export function repl() {
  const sleeps = sleepsUntilChristmas();
  const when = sleeps === 0 ? 'Merry Christmas!' : `${sleeps} ${sleeps === 1 ? 'sleep' : 'sleeps'} until Christmas.`;
  console.log(`Kringle. ${when}\nSign off with "Love, <your name>" to leave.\n`);

  const interpreter = createInterpreter();
  const rl = createInterface({ input: process.stdin, output: process.stdout, prompt: '*<:-) ' });
  let buffer = '';
  const reset = () => {
    buffer = '';
    rl.setPrompt('*<:-) ');
    rl.prompt();
  };

  rl.on('line', (line) => {
    buffer += (buffer ? '\n' : '') + line;
    try {
      const program = parse(buffer, { letter: false });
      const value = interpreter.run(program);
      if (value !== undefined && value !== null) console.log(show(value, true));
      if (program.author !== null) {
        console.log(`Merry Christmas, ${program.author || 'whoever you are'}!`);
        rl.close();
        return;
      }
    } catch (error) {
      if (!(error instanceof KringleError)) throw error;
      // An unfinished block: keep reading. A blank line gives up on it.
      if (error.incomplete && line.trim()) {
        rl.setPrompt('  ... ');
        rl.prompt();
        return;
      }
      console.error(error.format(buffer));
    }
    reset();
  });
  rl.on('SIGINT', () => {
    console.log();
    if (buffer) reset();
    else rl.close();
  });
  rl.prompt();
}
