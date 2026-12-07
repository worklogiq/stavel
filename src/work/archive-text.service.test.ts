import assert from 'node:assert/strict';
import test from 'node:test';
import { outsideCaptureIdentity } from './archive-text.service.js';

test('capture identity blocks retain exact UTF-8/CRLF while current text is transformed', () => {
  const idea = '<!-- stavel:idea\r\n{"text":"[old](old.md) ☃"}\r\n-->';
  const task = '<!-- stavel:task\n{"source":"old.md"}\n-->';
  const text = `[Current](old.md)\n${idea}\n${task}\n[Current](old.md)`;
  assert.equal(
    outsideCaptureIdentity(text, (part) => part.replaceAll('old.md', 'history/new.md')),
    `[Current](history/new.md)\n${idea}\n${task}\n[Current](history/new.md)`,
  );
});
