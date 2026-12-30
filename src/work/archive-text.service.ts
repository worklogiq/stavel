/** Capture payloads are historical identities, not current Markdown references. */
export function outsideCaptureIdentity(text: string, transform: (text: string) => string): string {
  let cursor = 0;
  let output = '';
  for (const match of text.matchAll(/<!-- stavel:(?:idea|task|defect)\r?\n[\s\S]*?\r?\n-->/g)) {
    output += transform(text.slice(cursor, match.index)) + match[0];
    cursor = match.index! + match[0].length;
  }
  return output + transform(text.slice(cursor));
}
