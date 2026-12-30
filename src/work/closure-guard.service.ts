import { requiresActivation } from '../configuration/activation.service.js';
import { fileBytes, Refused } from '../filesystem/filesystem.service.js';
import { deliveryAuthority } from '../lifecycle/delivery-authority.service.js';
import { parseMarkdownWork } from './markdown-record.service.js';
import { plain } from './work.schema.js';

type Effect = { path: string; content?: string | Buffer | null; encoding?: string };

// Inspect proposed bytes, not the caller's requested operation or optional metadata.
function completed(name: string, bytes: Buffer | null, tasks = false) {
  const ids = new Set<string>();
  if (!bytes) return ids;
  const add = (owner: unknown, item: unknown, markdown = false) => {
    if (!plain(item) || (item.workType === 'task') !== tasks) return;
    const status = markdown && item.packetFile ? item.coordinationStatus : item.status;
    if (status === 'completed') ids.add(JSON.stringify([owner, item.id]));
  };
  if (/\.md$/i.test(name) && bytes.includes('<!-- stavel:work')) {
    const item = parseMarkdownWork(bytes.toString('utf8'), name)?.value;
    add(item?.ownerId, item, true);
  }
  // Registry status sources are JSON regardless of extension. Inspect bytes even
  // on a generic saved effect without a registry hint.
  if (bytes.includes('{')) {
    let data: unknown;
    try {
      data = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
    } catch {
      return ids;
    }
    if (plain(data) && typeof data.capabilityId === 'string' && Array.isArray(data.items))
      for (const item of data.items) add(data.capabilityId, item);
  }
  return ids;
}
export function sealedTask(value: import('./work.types.js').WorkPlan) {
  const work = value.checkedClose?.basis.work;
  const status = value.changes.at(-1);
  return !!(
    work &&
    status &&
    completed(status.path, Buffer.from(status.content, status.encoding ?? 'utf8'), true).has(
      JSON.stringify([work.capabilityId, work.itemId]),
    )
  );
}

export function guardUncheckedClosure(root: string, effects: Effect[]) {
  if (process.env.STAVEL_REVIEW_AUTHORITY === undefined && !requiresActivation(root)) return;
  for (const change of effects) {
    if (change.content == null) continue;
    const next = completed(
      change.path,
      Buffer.from(change.content as string, change.encoding === 'base64' ? 'base64' : 'utf8'),
    );
    if (!next.size) continue;
    const before = completed(change.path, fileBytes(root, change.path));
    if (
      [...next].some((id) => !before.has(id)) &&
      (requiresActivation(root) || deliveryAuthority(root)?.policy.close === 'required')
    )
      throw new Refused('Protected completion requires checked CLOSE and fresh independent review');
  }
}
