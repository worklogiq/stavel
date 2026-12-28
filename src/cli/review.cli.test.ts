import test from 'node:test';
import assert from 'node:assert/strict';
import { deliveryFixture } from '../lifecycle/delivery-review.fixture.js';
import { parse } from './arguments.cli.js';
import type { CliCommandContext } from './cli.types.js';
import { runReview } from './review.cli.js';

test('review CLI withholds mandatory PR, replays checked completion preview outside evaluated tree', (t) => {
  const f = deliveryFixture(t);
  const command = (words: string[], data?: unknown) => {
    const parsed = parse(['review', ...words, '--json', '--base', 'main']);
    let output = '';
    const code = runReview({
      parsed,
      root: f.root,
      flags: parsed.flags,
      values: parsed.values,
      input: () => data,
      required: (name: string) => parsed.values[name],
      out: (s: string) => (output += s),
    } as unknown as CliCommandContext);
    return { code, report: JSON.parse(output) };
  };
  f.commit('review');
  assert.equal(command(['pr']).code, 1);
  const status = command(['status']);
  assert.equal(status.code, 2);
  f.grant('pr-decline', status.report.basis);
  assert.equal(command(['pr']).code, 1);
  f.verdict(status.report.basis);
  assert.equal(command(['pr']).code, 0);
  const args = ['close', '--input', 'external.json'];
  const pending = command([...args, '--preview'], { update: f.update });
  assert.equal(pending.report.state, 'pending');
  const apply = [...args, '--apply', '--approve', pending.report.digest];
  assert.throws(() => command([...apply, '--preview'], pending.report), /preview/);
  assert.throws(() => command(['pr', '--input', 'wrong']), /review/);
  f.verdict(pending.report.plan.basis);
  f.grant('checked-close', pending.report.plan.basis, { requester: 'owner' });
  f.grant('delivery-receipt', pending.report.plan.basis, { receipt: 'ticket' });
  assert.equal(command(apply, pending.report).report.changed, 1);
});
