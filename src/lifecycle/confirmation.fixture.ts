import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import type { TestContext } from 'node:test';
import { fixture } from '../philosophies/concept.fixture.js';
import type { EngineeringIntent } from '../philosophies/concept.types.js';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { planVibeCheckpoint } from './vibe-checkpoint.service.js';
import { sourcePin } from './proposal-revision.service.js';
import { resolvePlanConfirmation } from './plan-confirmation.service.js';
import type {
  ConfirmationAuthority,
  ConsentDecision,
  ProposalRevision,
} from './plan-confirmation.types.js';

export function confirmationFixture(t: TestContext) {
  const f = fixture(t);
  f.write(
    'stavel.config.json',
    jsonText({ schemaVersion: 1, workflow: { work: { participation: 'disabled' } } }),
  );
  return { ...f, ...confirmationAt(t, f.root, f.write) };
}

// Simulate separately administered stores alongside the isolated repository.
export function confirmationAt(
  t: TestContext,
  root: string,
  write: (name: string, body: string) => void,
) {
  const directory = path.dirname(root);
  for (const key of ['STAVEL_INTENT_AUTHORITY', 'STAVEL_CONFIRMATION_AUTHORITY']) {
    const old = process.env[key];
    t.after(() => {
      if (old === undefined) delete process.env[key];
      else process.env[key] = old;
    });
  }
  const intentFile = (process.env.STAVEL_INTENT_AUTHORITY = path.join(directory, 'intent.json'));
  const store = (process.env.STAVEL_CONFIRMATION_AUTHORITY = path.join(directory, 'history.json'));
  const project = 'reports',
    scope = 'repository',
    owner = 'exports',
    proposal = 'empty-download';
  const design = 'docs/design.md',
    criteria = 'docs/acceptance.md',
    checkpoint = 'docs/' + proposal + '.recon.md';
  const alignment = { confirmed: true, instruction: 'user:fixture-proposal' };
  const read = () => fs.readFileSync(path.join(root, checkpoint), 'utf8');
  write(design, 'Use the existing streaming formatter.\n');
  write(criteria, 'Verify declared schema and schema-free output.\n');
  const a: ConfirmationAuthority = {
    schemaVersion: 1,
    repository: root,
    project,
    requester: 'requester',
    delegates: [],
    records: [],
    decisions: [],
  };
  const intents: EngineeringIntent[] = [];
  const save = () => {
    fs.writeFileSync(
      intentFile,
      jsonText({ schemaVersion: 1, repository: root, records: intents }),
    );
    fs.writeFileSync(store, jsonText(a));
  };
  const ref = (revision: number) => 'request:empty-download/' + revision;
  const select = { root, proposalRef: proposal };
  const inspect = () => resolvePlanConfirmation(select);
  function revision(revision: number, worker = false) {
    const p: ProposalRevision = {
      proposal,
      project,
      scope,
      owner,
      revision,
      origin: 'vibe',
      confirmationPolicy: 'requester-per-revision',
      originRef: ref(1),
      intentRef: ref(revision),
      plan: checkpoint + '#stavel-evidence=proposal-' + revision,
      design,
      criteria,
      ...(revision === 1 ? {} : { supersedes: revision - 1 }),
      paths: ['src/exports', 'tests/exports', ...(worker ? ['src/worker'] : [])],
      surfaces: worker ? ['service-api', 'persistence'] : ['service-api'],
      mechanisms: worker ? ['Queue with opaque job handles'] : ['Stream directly'],
      risks: worker ? ['Retention, revocation and worker access'] : ['Header compatibility'],
      effects: [
        revision === 1 ? 'Emit on every empty result' : 'Only downloads with declared schema',
      ],
    };
    return {
      root,
      ownerPath: 'docs',
      id: proposal,
      trigger: 'decision' as const,
      summary: p.effects[0],
      nextAction: 'Confirm or correct',
      sources: [design, criteria],
      alignment,
      proposal: p,
      ...(revision === 1 ? {} : { expectedDigest: digest(read()) }),
    };
  }
  function register(p: ProposalRevision) {
    intents.push({
      schemaVersion: 1,
      id: proposal,
      revision: p.revision,
      supersedes: p.supersedes,
      project,
      scope,
      owner,
      source: p.intentRef,
      issuer: a.requester,
      outcome: p.effects[0],
      proposedSurfaces: p.surfaces,
    });
    a.records.push({
      ...p,
      planDigest: sourcePin(root, p.plan).digest,
      designDigest: sourcePin(root, p.design).digest,
      criteriaDigest: sourcePin(root, p.criteria).digest,
    });
    save();
  }
  function append(worker = false) {
    const input = revision(a.records.length + 1, worker);
    applyPlan(planVibeCheckpoint(input));
    register(input.proposal);
  }
  function grant(
    type: ConsentDecision['type'] = 'plan-confirmation',
    overrides: Partial<ConsentDecision> = {},
  ) {
    const { subject } = inspect();
    assert.ok(subject, 'expected a resolved proposal subject: ' + JSON.stringify(inspect()));
    const row: ConsentDecision = {
      type,
      proposal,
      subject,
      issuer: 'requester',
      source: 'decision:' + (42 + a.decisions.length),
      issuedAt: new Date(Date.now() - 1000).toISOString(),
      expiresAt: new Date(Date.now() + 60000).toISOString(),
      result: 'approved',
      revoked: false,
      ...overrides,
    };
    a.decisions.push(row);
    save();
    return row;
  }
  return {
    store,
    intentFile,
    a,
    save,
    select,
    inspect,
    read,
    revision,
    register,
    append,
    grant,
    checkpoint,
  };
}
