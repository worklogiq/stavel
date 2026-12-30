import type { Question, Track } from '../framework.types.js';
import { digest, fileBytes, jsonText, Refused } from '../filesystem/filesystem.service.js';
import { applicability } from '../inspection/question-applicability.service.js';
import { answerValue, validAnswer } from '../inspection/question-answers.service.js';
import { evaluateQuestions } from '../inspection/question-evaluation.service.js';
import type { RepositoryInspection } from '../inspection/inspection.types.js';
import type { ContextQuestion } from '../inspection/engineering-context.types.js';
import { plain } from '../work/work.schema.js';
import type { SurfaceTrigger } from '../philosophies/concept.types.js';
import { passage } from '../philosophies/concept-sources.service.js';

export function questionDigest(question: Question) {
  // Exact catalog bytes remain in the input identity. Editorial prompt changes do not invalidate answers.
  const { prompt: _prompt, version: _version, ...meaning } = question;
  return digest(jsonText(meaning));
}

function dependencies(q: Question) {
  const implicit = (Array.isArray(q.applicability) ? q.applicability : [q.applicability]).flatMap(
    (v) =>
      plain(v) ? [v.answer, v.requires].filter((s): s is string => typeof s === 'string') : [],
  );
  return [
    ...new Set(
      [...((q.dependencies as string[]) ?? []), ...implicit].map((s) =>
        s.replace(/^questions\./, ''),
      ),
    ),
  ];
}
function ordered(values: Question[], selected: Set<string>) {
  const questions = new Map(values.map((q) => [q.id, q]));
  const active = new Set<string>(),
    done = new Map<string, Question>();
  const visit = (id: string) => {
    if (done.has(id)) return;
    const q = questions.get(id);
    if (!q || active.has(id)) throw new Refused('Unknown or cyclic question dependency ' + id);
    active.add(id);
    for (const key of dependencies(q)) visit(key);
    active.delete(id);
    done.set(id, q);
  };
  for (const id of [...selected].sort()) visit(id);
  return [...done.values()];
}

const capabilities: Record<string, string> = {
  'browser-ui': 'human-interface',
  'service-api': 'api',
  'schema-change': 'persistence',
  persistence: 'persistence',
  deployment: 'deployment',
  'external-integrations': 'external-integrations',
};

export const surfaceCapabilities = (surfaces: SurfaceTrigger[]) =>
  surfaces.map((s) => capabilities[s.surface]).filter(Boolean);
export function contextDecisions(
  inspection: RepositoryInspection,
  scope: string,
  surfaces: SurfaceTrigger[],
  catalogRoot: string,
  checksOnly: boolean,
  track?: Track,
) {
  const { configuration, manifest, root } = inspection;
  const bytes = fileBytes(catalogRoot, 'config/decisions.catalog.json');
  if (!bytes) throw new Refused('Missing question catalog');
  const catalog = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
  const definitions = Object.values(configuration.definitions.questions ?? {}).filter(
    (q) =>
      q.questionStage !== 'artifact' && !(q.questionStage === undefined && q.fact && q.requiredFor),
  ) as unknown as Question[];
  const requiredByCheck = new Set(
    Object.values(configuration.definitions.checks ?? {}).flatMap((c) => {
      const selected = configuration.config.rules?.[String(c.ruleId ?? c.id)];
      if (selected === false || (plain(selected) && selected.enabled === false)) return [];
      return (c.dependencies ?? [])
        .filter((id) => id.startsWith('questions.'))
        .map((id) => id.slice(10));
    }),
  );
  const ids = new Set([
    ...requiredByCheck,
    ...definitions
      .filter((q) => !checksOnly || q.id.startsWith('configuration.rules.'))
      .map((q) => q.id),
  ]);
  const questions = ordered(definitions, ids);
  const triggers = surfaceCapabilities(surfaces);
  const activeTrack = track ?? (manifest?.track as Track | undefined) ?? 'existing';
  const scoped = {
    ...configuration,
    definitions: {
      ...configuration.definitions,
      questions: Object.fromEntries(
        questions.map((q) => [q.id, q]),
      ) as typeof configuration.definitions.questions,
    },
  };
  const answers = evaluateQuestions(
    { root, scope, track: activeTrack },
    inspection,
    scoped,
    triggers,
  );
  for (const q of answers.questions)
    if (!ids.has(q.id) && !checksOnly && !questions.some((d) => d.id === q.id)) questions.push(q);
  const saved =
    plain(manifest?.alignment) &&
    manifest.alignment.confirmed === true &&
    typeof manifest.alignment.instruction === 'string' &&
    manifest.alignment.instruction.trim() &&
    plain(manifest.decisions)
      ? manifest.decisions
      : {};
  const rows: ContextQuestion[] = [];
  const unresolved: string[] = [],
    unknown: string[] = [];
  const byId = new Map<string, ContextQuestion>();
  for (const q of questions) {
    const { id } = q;
    const selected = configuration.decisions.filter(
      (d) => d.id === id && (d.scope === 'repository' || d.scope === scope),
    );
    const decision = selected.find((d) => d.scope === scope) ?? selected[0];
    const raw = decision
      ? decision.value
      : Object.hasOwn(saved, id)
        ? saved[id]
        : answers.resolved[id];
    const record = plain(raw) && typeof raw.status === 'string' ? raw : undefined;
    const answer = answerValue(raw);
    const status = decision?.status !== 'accepted' && decision ? decision.status : record?.status;
    const supplied = raw !== undefined;
    const deferred = [
      'not-applicable',
      'deferred',
      'unanswered',
      'proposed',
      'proposed-from-observation',
      'conflict',
    ].includes(String(status));
    const answered = supplied && !deferred;
    const required =
      q.required !== false || requiredByCheck.has(id) || answers.unresolved.includes(id);
    const deps = dependencies(q);
    const uncertain = deps.some((k) => {
      const parent = byId.get(k)!;
      return (
        parent.applicable !== false &&
        (parent.validity !== 'valid' || parent.evidence !== 'supported')
      );
    });
    const disabled = deps.some((k) => byId.get(k)?.applicable === false);
    const applies = applicability(q, inspection, answers.resolved, activeTrack, triggers);
    const applicable = disabled ? false : uncertain ? 'unknown' : applies;
    const capability = plain(q.applicability) ? q.applicability.capability : undefined;
    const trigger =
      typeof capability === 'string'
        ? surfaces.find((s) => capabilities[s.surface] === capability)
        : undefined;
    const source =
      decision?.source ??
      (typeof record?.source === 'string'
        ? record.source
        : Object.hasOwn(saved, id)
          ? String((manifest!.alignment as { instruction: string }).instruction)
          : supplied
            ? 'resolved-policy'
            : null);
    const version = Number(q.version ?? 1),
      fingerprint = questionDigest(q);
    const prior = decision?.questionVersion,
      priorDigest = decision?.questionDigest;
    const history =
      prior === undefined && priorDigest === undefined
        ? 'unknown'
        : !Number.isSafeInteger(prior) ||
            Number(prior) < 1 ||
            typeof priorDigest !== 'string' ||
            !/^[a-f0-9]{64}$/.test(priorDigest) ||
            Number(prior) > version ||
            (prior === version && priorDigest !== fingerprint)
          ? 'incompatible'
          : prior === version
            ? 'unchanged'
            : 'revised';
    const reasons: string[] = [];
    if (trigger) reasons.push(trigger.surface);
    if (deferred) reasons.push(String(status));
    if (uncertain) reasons.push('unresolved-dependency');
    if (history === 'incompatible') reasons.push('unsupported-question-revision');
    const conflict = status === 'not-applicable' && applicable === true;
    const valid =
      validAnswer(q, answer) &&
      history !== 'incompatible' &&
      !(typeof answer === 'string' && /^(?:tbd|todo|unknown)$/i.test(answer.trim()));
    let evidence: ContextQuestion['evidence'] = conflict
      ? 'contradicted'
      : !answered || !source
        ? 'missing'
        : 'supported';
    if (evidence === 'supported' && source) {
      if (/^(?:unknown|tbd|todo)$/i.test(source.trim())) evidence = 'missing';
      else if (/\.md(?:#.*)?$/i.test(source) && !source.includes(':')) {
        try {
          passage(
            root,
            source,
            typeof decision?.sourceSha256 === 'string' ? decision.sourceSha256 : undefined,
          );
        } catch {
          evidence = 'missing';
        }
      } else if (q.evidenceRequired === true) evidence = 'unknown';
    }
    if (
      answered &&
      Object.hasOwn(answers.resolved, id) &&
      jsonText(answerValue(answers.resolved[id])) !== jsonText(answer)
    )
      evidence = 'contradicted';
    const validity = answered ? (valid ? 'valid' : 'invalid') : 'unassessed';
    const row: ContextQuestion = {
      id,
      scope,
      version,
      questionDigest: fingerprint,
      required,
      applicable,
      answered,
      validity,
      evidence,
      answerSource: source,
      answerScope: decision?.scope ?? (source ? 'repository' : null),
      history,
      reasons,
      triggerSource: trigger?.source,
    };
    rows.push(row);
    byId.set(id, row);
    if (required && applicable !== false) {
      if (applicable === 'unknown' || evidence === 'unknown') unknown.push(id);
      else if (!answered || !valid || evidence !== 'supported' || answers.unresolved.includes(id))
        unresolved.push(id);
    }
  }
  return {
    questions: rows,
    unresolved,
    unknown,
    questionCatalog: {
      version: Number(catalog.version ?? 1),
      digest: digest(jsonText(rows.map((q) => [q.id, q.version, q.questionDigest]))),
      bytesSha256: digest(bytes),
    },
  };
}
