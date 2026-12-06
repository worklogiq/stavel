import fs from 'node:fs';
import path from 'node:path';

/** Include directory identities when verifying write-free guided preparation. */
export function snapshot(root: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!fs.existsSync(root)) return result;
  const visit = (directory: string): void => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      const name = path.relative(root, file).replace(/\\/g, '/');
      if (entry.isDirectory()) {
        result[`${name}/`] = 'directory';
        visit(file);
      } else result[name] = fs.readFileSync(file).toString('base64');
    }
  };
  visit(root);
  return result;
}
