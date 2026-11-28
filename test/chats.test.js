'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { profileNote, cleanChat } = require('../src/lib/chats');

describe('chats', () => {
  it('formats a profile note and skips empty fields', () => {
    assert.equal(profileNote(null), '');
    assert.equal(
      profileNote({ name: 'Ivan', role: 'Go', notes: '' }),
      'Name: Ivan\nInterviewing for: Go'
    );
  });

  it('sanitizes chats: ids, kinds, no me-turns, context cap', () => {
    const chat = cleanChat(
      {
        id: 'x'.repeat(80),
        title: '',
        messages: [{ kind: 'bot', text: 'a' }, { kind: 'evil', text: 'b' }],
        turns: [
          { role: 'me', text: 'mine' },
          { role: 'interviewer', text: 'Q?' },
        ],
        context: 'n'.repeat(50),
      },
      10
    );
    assert.equal(chat.id.length, 40);
    assert.equal(chat.title, 'New chat');
    assert.equal(chat.messages[1].kind, 'user');
    assert.equal(chat.turns.length, 1);
    assert.equal(chat.turns[0].role, 'interviewer');
    assert.equal(chat.context.length, 10);
  });

  it('drops chats without an id', () => {
    assert.equal(cleanChat({}).id, '');
  });
});
