import path from 'node:path';
import { Refused, jsonText, relativeName } from '../filesystem/filesystem.service.js';
import type { PacketManifest } from './lifecycle.types.js';
import { safeId } from './execution-validation.service.js';
import { visibleMarkdown } from './source-reference.service.js';

const begin = '<!-- stavel:delivery v1 -->';
const end = '<!-- /stavel:delivery -->';

export function packetGraph(manifest: PacketManifest): string {
  if (!manifest.plan) throw new Refused('versioned packet requires its canonical execution plan');
  const home = path.posix.dirname(manifest.plan);
  return [
    begin,
    '| Slice | Path | Dependencies |',
    '| --- | --- | --- |',
    ...manifest.slices.map(
      (slice) =>
        `| ${slice.id} | ${path.posix.relative(home, slice.path)} | ${slice.dependencies.join(', ') || 'None'} |`,
    ),
    end,
  ].join('\n');
}

export function readPacketGraph(plan: string, planPath: string): PacketManifest['slices'] {
  const visible = visibleMarkdown(plan);
  if (visible.split(begin).length !== 2 || visible.split(end).length !== 2)
    throw new Refused('execution plan requires exactly one canonical delivery graph');
  const start = visible.indexOf(begin),
    finish = visible.indexOf(end);
  if (finish < start) throw new Refused('invalid canonical delivery graph order');
  const lines = plan
    .slice(start + begin.length, finish)
    .trim()
    .split(/\r?\n/);
  if (
    lines.shift() !== '| Slice | Path | Dependencies |' ||
    lines.shift() !== '| --- | --- | --- |'
  )
    throw new Refused('unsupported canonical delivery graph columns');
  return lines.map((line) => {
    const cells = line.split('|').map((cell) => cell.trim());
    if (cells.length !== 5 || cells[0] || cells[4]) throw new Refused('invalid delivery graph row');
    const name = relativeName(cells[2]!);
    return {
      id: safeId(cells[1]!),
      path: path.posix.join(path.posix.dirname(planPath), name),
      dependencies: cells[3] === 'None' ? [] : cells[3]!.split(',').map((id) => id.trim()),
    };
  });
}

/** Version 2 persists integrity and ownership, with the graph owned by the plan. */
export function manifestContent(manifest: PacketManifest): string {
  if (manifest.schemaVersion === 1) return jsonText(manifest);
  const { slices: _derivedGraph, ...integrity } = manifest;
  return jsonText(integrity);
}
