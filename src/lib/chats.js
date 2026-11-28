'use strict';

function profileNote(profile) {
  if (!profile || typeof profile !== 'object') return '';
  return [
    ['Name', profile.name],
    ['Interviewing for', profile.role],
    ['Experience', profile.experience],
    ['Key skills', profile.skills],
    ['Notes', profile.notes],
  ]
    .filter(([, value]) => String(value || '').trim())
    .map(([label, value]) => `${label}: ${String(value).trim()}`)
    .join('\n');
}

function cleanChat(raw, contextLimit) {
  const messages = Array.isArray(raw?.messages) ? raw.messages : [];
  const turns = Array.isArray(raw?.turns) ? raw.turns : [];
  const limit = Number.isFinite(contextLimit) ? contextLimit : 16000;
  return {
    id: String(raw?.id || '').slice(0, 40),
    title: String(raw?.title || 'New chat').slice(0, 80) || 'New chat',
    updatedAt: Number(raw?.updatedAt) || Date.now(),
    summary: String(raw?.summary || '').slice(0, 4000),
    messages: messages.slice(-250).map((m) => ({
      kind: m?.kind === 'bot' || m?.kind === 'error' ? m.kind : 'user',
      text: String(m?.text || '').slice(0, 16000),
    })),
    turns: turns
      .filter((t) => t?.role !== 'me')
      .slice(-40)
      .map((t) => ({
        role: 'interviewer',
        text: String(t?.text || '').slice(0, 2000),
      })),
    context: String(raw?.context || '').slice(0, limit),
  };
}

module.exports = { profileNote, cleanChat };
