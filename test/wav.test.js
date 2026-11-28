'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { silentWav, isWav } = require('../src/lib/wav');

describe('wav', () => {
  it('writes a 16 kHz 16-bit mono PCM header', () => {
    const buf = silentWav(0.4, 16000);
    assert.equal(isWav(buf), true);
    assert.equal(buf.toString('ascii', 8, 12), 'WAVE');
    assert.equal(buf.readUInt16LE(20), 1);
    assert.equal(buf.readUInt16LE(22), 1);
    assert.equal(buf.readUInt32LE(24), 16000);
    assert.equal(buf.readUInt16LE(34), 16);
    const n = Math.round(16000 * 0.4);
    assert.equal(buf.length, 44 + n * 2);
    assert.equal(buf.readUInt32LE(40), n * 2);
  });

  it('rejects non-wav', () => {
    assert.equal(isWav(Buffer.from('webm')), false);
  });
});
