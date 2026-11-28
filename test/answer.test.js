'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { splitAnswer, stripPartialMark, SOLUTION_MARK } = require('../src/lib/answer');

describe('splitAnswer', () => {
  it('splits spoken text from the solution fence', () => {
    const parts = splitAnswer(`Say this first\n${SOLUTION_MARK}\nfunc main() {}`);
    assert.equal(parts.say, 'Say this first');
    assert.match(parts.solution, /func main/);
  });

  it('hides a partial mark while the stream is still writing it', () => {
    assert.equal(stripPartialMark('hello <<<SOLUT'), 'hello ');
    assert.equal(splitAnswer('hello <<<SOLU').solution, '');
    assert.equal(splitAnswer('hello <<<SOLU').say, 'hello');
  });

  it('treats missing mark as all spoken', () => {
    const parts = splitAnswer('just talk');
    assert.equal(parts.say, 'just talk');
    assert.equal(parts.solution, '');
  });
});
