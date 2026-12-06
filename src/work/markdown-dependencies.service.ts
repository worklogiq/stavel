import { Refused } from '../filesystem/filesystem.service.js';
import type { WorkReport } from './work.types.js';

/** Initiative dependencies are identities, not a second editable progress table. */
export function validateWorkDependencies(report: WorkReport): void {
  const items = new Map(report.items.map((entry) => [entry.item.id, entry.item]));
  const visiting = new Set<string>(),
    visited = new Set<string>();
  const visit = (id: string): void => {
    if (visiting.has(id)) throw new Refused(`cyclic native work dependencies at ${id}`);
    if (visited.has(id)) return;
    visiting.add(id);
    const item = items.get(id)!;
    const dependencies = item.dependencies ?? [];
    if (
      !Array.isArray(dependencies) ||
      dependencies.some((value) => typeof value !== 'string') ||
      new Set(dependencies).size !== dependencies.length
    )
      throw new Refused(`${id}: dependencies must be distinct native work identities`);
    for (const dependency of dependencies as string[]) {
      if (!items.has(dependency))
        throw new Refused(`${id}: unknown native dependency ${dependency}`);
      visit(dependency);
    }
    item.blockedBy = dependencies.filter(
      (dependency) => items.get(dependency)!.status !== 'completed',
    );
    if (item.status === 'completed' && (item.blockedBy as string[]).length)
      throw new Refused(`${id}: completion contradicts incomplete native dependencies`);
    visiting.delete(id);
    visited.add(id);
  };
  for (const id of items.keys()) visit(id);
}
