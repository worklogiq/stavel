import assert from 'node:assert/strict';
import test from 'node:test';
import { findMojibakeInText } from './encoding.rule.js';

test('inherited broken punctuation is diagnosed without rejecting ordinary Unicode names', () => {
  for (const fragment of [
    [0x0161, 0x00ac, 0x00c5],
    [0x0161, 0x00c5, 0x201c],
    [0x0161, 0x00cb, 0x0153],
  ]) {
    const text = `# Valid heading\nUnreadable ${String.fromCodePoint(...fragment)} prose.\n`;
    const found = findMojibakeInText(text);
    assert(
      found.some(
        (finding) => finding.code === 'legacy-punctuation-fragments' && finding.line === 2,
      ),
    );
  }
  const validNames = String.fromCodePoint(0x0160) + 'arka ' + String.fromCodePoint(0x00c5) + 'se';
  const punctuation =
    String.fromCodePoint(0x201c) + 'Readable' + String.fromCodePoint(0x201d, 0x2014);
  assert.deepEqual(findMojibakeInText(`${validNames}: ${punctuation}`), []);
});
