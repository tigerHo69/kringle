#!/usr/bin/env node
import { readFileSync, readSync, writeSync } from 'node:fs';
import { KringleError, judge, parse, run } from '../src/index.js';
import { repl } from '../src/repl.js';

const HELP = `Kringle: every program is a letter to Santa.

  kringle                 write to Santa interactively
  kringle <file.xmas>     run a letter
  kringle judge <file>    find out if your code is naughty or nice
  kringle --version
  kringle --help`;

// Reads one line from stdin synchronously, a byte at a time so that
// nothing meant for a later question is swallowed.
function ask(question) {
  writeSync(1, `${question} `);
  const bytes = [];
  const byte = Buffer.alloc(1);
  for (;;) {
    let read;
    try {
      read = readSync(0, byte, 0, 1, null);
    } catch (error) {
      if (error.code === 'EOF') break;
      if (error.code !== 'EAGAIN') throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
      continue;
    }
    if (read === 0 || byte[0] === 10) break;
    bytes.push(byte[0]);
  }
  return Buffer.from(bytes).toString('utf8').replace(/\r$/, '');
}

function open(file) {
  try {
    return readFileSync(file, 'utf8');
  } catch (error) {
    console.error(`Lost in the post: can't read "${file}" (${error.code}).`);
    process.exit(2);
  }
}

function attempt(file, action) {
  const source = open(file);
  try {
    action(source);
  } catch (error) {
    if (!(error instanceof KringleError)) throw error;
    console.error(error.format(source, file));
    process.exitCode = 1;
  }
}

const [command, file] = process.argv.slice(2);

if (command === undefined) {
  repl();
} else if (command === '--help' || command === '-h') {
  console.log(HELP);
} else if (command === '--version' || command === '-v') {
  console.log(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version);
} else if (command === 'judge') {
  if (!file) {
    console.error(HELP);
    process.exit(2);
  }
  attempt(file, (source) => {
    const program = parse(source);
    const { nice, score, reasons } = judge(program);
    console.log(`Dear ${program.author},\n`);
    for (const { points, reason } of reasons) console.log(`  ${String(points > 0 ? `+${points}` : points).padStart(3)}  ${reason}`);
    console.log(`\nYour code scored ${score}/100. You are on the ${nice ? 'NICE' : 'NAUGHTY'} list.`);
    console.log(nice ? 'Ho ho ho! Santa' : 'Coal is in the post. Santa');
    process.exitCode = nice ? 0 : 1;
  });
} else {
  attempt(command, (source) => run(source, { ask }));
}
