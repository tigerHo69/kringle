import { KringleError, closest } from './errors.js';
import { createBuiltins } from './builtins.js';
import { equal, isElf, show, typeName } from './values.js';

const MAX_DEPTH = 500;

class Scope {
  constructor(parent = null) {
    this.parent = parent;
    this.gifts = new Map();
  }
  find(name) {
    for (let scope = this; scope; scope = scope.parent) if (scope.gifts.has(name)) return scope;
    return null;
  }
  names() {
    return [...this.gifts.keys(), ...(this.parent?.names() ?? [])];
  }
}

// Statements return undefined, or one of these to unwind the enclosing blocks.
const BREAK = { type: 'break' };
const CONTINUE = { type: 'continue' };

export function createInterpreter(options = {}) {
  const print = options.print ?? console.log;
  const builtins = new Scope();
  for (const [name, elf] of Object.entries(createBuiltins(options))) builtins.gifts.set(name, { name, ...elf });
  const globals = new Scope(builtins);
  let depth = 0;

  const fail = (kind, message, node) => {
    throw new KringleError(kind, message, node);
  };

  function find(name, scope, node) {
    const owner = scope.find(name);
    if (owner) return owner;
    const hint = closest(name, scope.names());
    return fail('name', `Nobody has wrapped a gift called "${name}".${hint ? ` Did you mean "${hint}"?` : ''}`, node);
  }

  function wrap(scope, name, value, node) {
    if (scope.gifts.has(name)) {
      fail('name', `"${name}" is already wrapped. Use "swap ${name} for ..." to change what's inside.`, node);
    }
    scope.gifts.set(name, value);
  }

  function truth(node, scope) {
    const value = evaluate(node, scope);
    if (typeof value === 'boolean') return value;
    return fail('type', `Santa needs to know if this is nice or naughty, but it is ${typeName(value)}.`, node);
  }

  function runBlock(body, scope) {
    for (const node of body) {
      const signal = execute(node, scope);
      if (signal) return signal;
    }
    return undefined;
  }

  function execute(node, scope) {
    switch (node.type) {
      case 'print':
        print(node.value ? show(evaluate(node.value, scope)) : '');
        return undefined;
      case 'expression':
        evaluate(node.value, scope);
        return undefined;
      case 'wrap':
        wrap(scope, node.name, evaluate(node.value, scope), node);
        return undefined;
      case 'swap':
        swap(node, scope);
        return undefined;
      case 'check':
        for (const { test, body } of node.branches) {
          if (truth(test, scope)) return runBlock(body, new Scope(scope));
        }
        return runBlock(node.otherwise, new Scope(scope));
      case 'while':
        while (truth(node.test, scope)) {
          const signal = runBlock(node.body, new Scope(scope));
          if (signal === BREAK) break;
          if (signal && signal !== CONTINUE) return signal;
        }
        return undefined;
      case 'each': {
        const list = evaluate(node.list, scope);
        if (!Array.isArray(list) && typeof list !== 'string') {
          fail('type', `You can only visit a list or some text, not ${typeName(list)}.`, node.list);
        }
        // Visit a copy, so that changing the list doesn't change the route.
        for (const item of [...list]) {
          const inner = new Scope(scope);
          inner.gifts.set(node.name, item);
          const signal = runBlock(node.body, inner);
          if (signal === BREAK) break;
          if (signal && signal !== CONTINUE) return signal;
        }
        return undefined;
      }
      case 'break':
        return BREAK;
      case 'continue':
        return CONTINUE;
      case 'elf':
        wrap(scope, node.name, { name: node.name, params: node.params, body: node.body, scope }, node);
        return undefined;
      case 'deliver':
        return { type: 'deliver', value: node.value ? evaluate(node.value, scope) : null };
      case 'coal': {
        const value = evaluate(node.value, scope);
        throw new KringleError('coal', show(value), node, { value });
      }
      case 'try': {
        const before = depth;
        try {
          return runBlock(node.body, new Scope(scope));
        } catch (error) {
          if (!(error instanceof KringleError)) throw error;
          depth = before;
          const inner = new Scope(scope);
          if (node.name) inner.gifts.set(node.name, error.value);
          return runBlock(node.rescue, inner);
        }
      }
      default:
        throw new Error(`Unknown statement: ${node.type}`);
    }
  }

  function swap(node, scope) {
    const { target } = node;
    if (target.type === 'name') {
      const owner = find(target.name, scope, target);
      if (owner === builtins) fail('name', `"${target.name}" is one of Santa's own elves and can't be swapped.`, target);
      owner.gifts.set(target.name, evaluate(node.value, scope));
      return;
    }
    const list = evaluate(target.object, scope);
    if (!Array.isArray(list)) fail('type', `You can only swap items in a list, not in ${typeName(list)}.`, target);
    const index = position(list, evaluate(target.index, scope), target.index);
    list[index] = evaluate(node.value, scope);
  }

  function position(items, index, node) {
    if (!Number.isInteger(index)) fail('type', `A position must be a whole number, not ${show(index, true)}.`, node);
    if (index < 0 || index >= items.length) {
      const range = items.length ? `they run from 0 to ${items.length - 1}` : 'it is empty';
      fail('range', `There is nothing at position ${index}; ${range}.`, node);
    }
    return index;
  }

  function evaluate(node, scope) {
    switch (node.type) {
      case 'literal':
        return node.value;
      case 'name':
        return find(node.name, scope, node).gifts.get(node.name);
      case 'list':
        return node.items.map((item) => evaluate(item, scope));
      case 'index': {
        const object = evaluate(node.object, scope);
        if (!Array.isArray(object) && typeof object !== 'string') {
          fail('type', `You can't look inside ${typeName(object)}.`, node);
        }
        const items = typeof object === 'string' ? [...object] : object;
        return items[position(items, evaluate(node.index, scope), node.index)];
      }
      case 'unary': {
        if (node.op === 'not') return !truth(node.value, scope);
        const value = evaluate(node.value, scope);
        if (typeof value !== 'number') fail('type', `You can't negate ${typeName(value)}.`, node);
        return -value;
      }
      case 'binary':
        return binary(node, scope);
      case 'call':
        return call(node, scope);
      default:
        throw new Error(`Unknown expression: ${node.type}`);
    }
  }

  function binary(node, scope) {
    const { op } = node;
    if (op === 'and') return truth(node.left, scope) && truth(node.right, scope);
    if (op === 'or') return truth(node.left, scope) || truth(node.right, scope);
    const a = evaluate(node.left, scope);
    const b = evaluate(node.right, scope);
    if (op === '==') return equal(a, b);
    if (op === '!=') return !equal(a, b);
    const numbers = typeof a === 'number' && typeof b === 'number';
    const strings = typeof a === 'string' && typeof b === 'string';
    if (op === '+') {
      if (numbers) return a + b;
      if (typeof a === 'string' || typeof b === 'string') return show(a) + show(b);
      if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
    }
    if (numbers || (strings && '<=>='.includes(op))) {
      switch (op) {
        case '-': return a - b;
        case '*': return a * b;
        case '<': return a < b;
        case '>': return a > b;
        case '<=': return a <= b;
        case '>=': return a >= b;
        case '/':
        case '%':
          if (b === 0) fail('math', "You can't share presents between zero children.", node);
          return op === '/' ? a / b : a % b;
      }
    }
    return fail('type', `"${op}" doesn't work between ${typeName(a)} and ${typeName(b)}.`, node);
  }

  function call(node, scope) {
    const elf = evaluate(node.callee, scope);
    if (!isElf(elf)) fail('type', `Only elves can be called, and this is ${typeName(elf)}.`, node.callee);
    const args = node.args.map((arg) => evaluate(arg, scope));
    if (args.length !== elf.params.length) {
      const wants = elf.params.length ? `${elf.params.length} (${elf.params.join(', ')})` : 'none';
      fail('type', `Wrong number of arguments for ${elf.name}: it wants ${wants}, but got ${args.length}.`, node);
    }
    if (elf.native) return elf.native(args, (kind, message) => fail(kind, message, node));
    if (depth >= MAX_DEPTH) fail('depth', `Elf "${elf.name}" called itself too deeply (over ${MAX_DEPTH} calls).`, node);
    const inner = new Scope(elf.scope);
    elf.params.forEach((param, i) => inner.gifts.set(param, args[i]));
    depth++;
    const signal = runBlock(elf.body, inner);
    depth--;
    return signal ? signal.value : null;
  }

  return {
    // Runs parsed statements. Returns the value of a final expression
    // statement, which the REPL shows.
    run(program) {
      depth = 0;
      try {
        let last;
        for (const node of program.body) {
          last = undefined;
          if (node.type === 'expression') last = evaluate(node.value, globals);
          else execute(node, globals);
        }
        return last;
      } catch (error) {
        if (error instanceof RangeError) throw new KringleError('depth', 'This program is nested too deeply.');
        throw error;
      }
    },
  };
}
