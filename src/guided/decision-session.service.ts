import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  Refused,
  assertNoLinks,
  contained,
  digest,
  jsonText,
  readJson,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { AnswersDocument } from '../framework.types.js';
import { validateAnswers } from '../planning/answers.schema.js';
import type {
  ApplyDecisionSessionResetResult,
  DecisionSession,
  DecisionSessionReset,
  DescribeDecisionSessionResetOptions,
} from './guided.types.js';

export function sessionDirectory(): string {
  if (process.platform === 'win32')
    return path.join(
      process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'),
      'Stavel',
      'sessions',
    );
  if (process.platform === 'darwin')
    return path.join(os.homedir(), 'Library', 'Caches', 'stavel', 'sessions');
  return path.join(
    process.env.XDG_CACHE_HOME ?? path.join(os.homedir(), '.cache'),
    'stavel',
    'sessions',
  );
}

export function sessionFile(root: string, cache = sessionDirectory()): string {
  const selectedRoot = targetRoot(root);
  const selectedCache = targetRoot(cache);
  const relation = path.relative(selectedRoot, selectedCache);
  if (
    !relation ||
    (relation !== '..' && !relation.startsWith(`..${path.sep}`) && !path.isAbsolute(relation))
  )
    throw new Refused('question session cache must stay outside the selected target');
  return contained(selectedCache, `${digest(selectedRoot)}.json`);
}

export function loadedSession(
  root: string,
  binding: string,
  file: string,
): AnswersDocument | undefined {
  if (!fs.existsSync(file)) return;
  const session = readJson<DecisionSession>(file);
  if (
    !session ||
    typeof session !== 'object' ||
    Array.isArray(session) ||
    Object.keys(session).some(
      (key) => !['schemaVersion', 'root', 'binding', 'answers', 'updated'].includes(key),
    ) ||
    session.schemaVersion !== 1 ||
    session.root !== targetRoot(root) ||
    session.binding !== binding ||
    typeof session.updated !== 'string'
  )
    throw new Refused(
      'saved question session is incompatible or stale; inspect it or explicitly clear ' +
        'the session before restarting',
    );
  validateAnswers(session.answers);
  if (
    typeof session.answers.alignment?.confirmed !== 'boolean' ||
    typeof session.answers.alignment.instruction !== 'string'
  )
    throw new Refused('saved question session has invalid alignment');
  return structuredClone(session.answers);
}

export function readDecisionSession(
  root: string,
  binding: string,
  cache?: string,
): AnswersDocument | undefined {
  const file = sessionFile(root, cache);
  if (fs.existsSync(`${file}.lock`))
    throw new Refused('question session has an active or uncertain writer; inspect before reading');
  return loadedSession(root, binding, file);
}

export function clearDecisionSession(root: string, cache?: string): void {
  applyDecisionSessionReset(describeDecisionSessionReset({ root, cache }));
}

export function decisionSessionHash(file: string): string | null {
  assertNoLinks(file);
  return fs.existsSync(file) ? digest(fs.readFileSync(file)) : null;
}

/** Select only the owning target's existing cache namespace; this never creates it. */
export function describeDecisionSessionReset(
  options: DescribeDecisionSessionResetOptions,
): DecisionSessionReset {
  const root = targetRoot(options.root),
    cache = targetRoot(options.cache ?? sessionDirectory()),
    file = sessionFile(root, cache);
  const result: DecisionSessionReset = {
    kind: 'stavel-session-reset',
    schemaVersion: 1,
    root,
    cache,
    file,
    beforeHash: decisionSessionHash(file),
  };
  preflightDecisionSessionReset(result);
  return result;
}

/** Read-only hash/lock check shared with compound initialization preflight. */
export function preflightDecisionSessionReset(reset: DecisionSessionReset): void {
  if (
    !reset ||
    typeof reset !== 'object' ||
    Array.isArray(reset) ||
    Object.keys(reset).sort().join('|') !== 'beforeHash|cache|file|kind|root|schemaVersion' ||
    reset.kind !== 'stavel-session-reset' ||
    reset.schemaVersion !== 1 ||
    typeof reset.root !== 'string' ||
    typeof reset.cache !== 'string' ||
    typeof reset.file !== 'string' ||
    (reset.beforeHash !== null &&
      (typeof reset.beforeHash !== 'string' || !/^[a-f0-9]{64}$/.test(reset.beforeHash)))
  )
    throw new Refused('invalid decision session reset descriptor');
  if (
    targetRoot(reset.root) !== reset.root ||
    targetRoot(reset.cache) !== reset.cache ||
    sessionFile(reset.root, reset.cache) !== reset.file
  )
    throw new Refused('decision session reset leaves its owning target/cache namespace');
  assertNoLinks(`${reset.file}.lock`);
  if (fs.existsSync(`${reset.file}.lock`))
    throw new Refused('question session has an active or uncertain writer; inspect before cleanup');
  if (decisionSessionHash(reset.file) !== reset.beforeHash)
    throw new Refused(
      'decision session changed since reset preview; preserve it and review a new preview',
    );
}

/** Clear only the reviewed cache file after successful setup, under its existing lock contract. */
export function applyDecisionSessionReset(
  reset: DecisionSessionReset,
): ApplyDecisionSessionResetResult {
  preflightDecisionSessionReset(reset);
  if (reset.beforeHash === null) return { state: 'absent', file: reset.file };
  let lock: number;
  try {
    lock = fs.openSync(`${reset.file}.lock`, 'wx');
  } catch {
    throw new Refused(
      'question session has a concurrent or uncertain writer; inspect before cleanup',
    );
  }
  try {
    if (decisionSessionHash(reset.file) !== reset.beforeHash)
      throw new Refused('decision session changed before checked cleanup; preserve it');
    fs.unlinkSync(reset.file);
    return { state: 'cleared', file: reset.file };
  } finally {
    fs.closeSync(lock);
    fs.unlinkSync(`${reset.file}.lock`);
  }
}

export function saveDecisionSession(
  root: string,
  binding: string,
  answers: AnswersDocument,
  cache?: string,
  expectedHash?: string | null,
): void {
  const file = sessionFile(root, cache);
  validateAnswers(answers);
  if (typeof binding !== 'string' || !binding.trim())
    throw new Refused('question session requires a binding');
  if (
    typeof answers.alignment?.confirmed !== 'boolean' ||
    typeof answers.alignment.instruction !== 'string'
  )
    throw new Refused('question session requires explicit alignment state');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let lock: number;
  try {
    lock = fs.openSync(`${file}.lock`, 'wx');
  } catch {
    throw new Refused('question session has a concurrent or uncertain writer');
  }
  const temporary = `${file}.${crypto.randomUUID()}.tmp`;
  try {
    if (
      expectedHash !== undefined &&
      (fs.existsSync(file) ? digest(fs.readFileSync(file)) : null) !== expectedHash
    )
      throw new Refused(
        'question session changed while answers were being gathered; inspect before ' + 'retrying',
      );
    loadedSession(root, binding, file);
    assertNoLinks(temporary);
    fs.writeFileSync(
      temporary,
      jsonText({
        schemaVersion: 1,
        root: targetRoot(root),
        binding,
        answers,
        updated: new Date().toISOString(),
      }),
      { flag: 'wx' },
    );
    fs.renameSync(temporary, file);
  } finally {
    fs.closeSync(lock);
    fs.unlinkSync(`${file}.lock`);
    if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
  }
}
