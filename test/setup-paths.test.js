'use strict';

const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const os = require('os');
const path = require('path');
const { settingsFile } = require('../bin/setup');

describe('setup paths', () => {
  const prev = process.env.SOBES_SETTINGS_DIR;
  after(() => {
    if (prev == null) delete process.env.SOBES_SETTINGS_DIR;
    else process.env.SOBES_SETTINGS_DIR = prev;
  });

  it('honours SOBES_SETTINGS_DIR', () => {
    const dir = path.join(os.tmpdir(), 'easysobes-test-settings');
    process.env.SOBES_SETTINGS_DIR = dir;
    assert.equal(settingsFile(), path.join(dir, 'settings.json'));
  });
});
