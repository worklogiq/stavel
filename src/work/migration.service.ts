import { change, plan, timestamp } from './plan-envelope.service.js';
import { readable } from './reader.service.js';
import type { WorkChange, WorkOptions, WorkPlan } from './work.types.js';
import { migrateMarkdownWork } from './markdown-migration.service.js';

/** The only supported conversion is schema 1 -> 2. It changes no user-selected state or policy. */
export function planWorkMigration(options: WorkOptions): WorkPlan {
  if (options.backend === 'markdown') return migrateMarkdownWork(options);
  const report = readable(options, true);
  const changes: Array<WorkChange | undefined> = [];
  if (report.registry!.schemaVersion === 1)
    changes.push(
      change(report.target, report.registryFile, { ...report.registry, schemaVersion: 2 }),
    );
  for (const cap of report.capabilities)
    if (cap.record.schemaVersion === 1) {
      const at = timestamp(options);
      const record = structuredClone(cap.record);
      record.schemaVersion = 2;
      record.items = record.items.map((item) => ({
        ...item,
        history: [
          ...(item.history ?? []),
          {
            at,
            operation: 'schema-migration',
            from: 1,
            to: 2,
            mechanism: 'deterministic',
            description: 'Schema-only conversion; existing decisions, state and history preserved.',
          },
        ],
      }));
      changes.push(change(report.target, cap.sourceFile, record));
    }
  return plan(options, 'migrate', report.sources, changes);
}
