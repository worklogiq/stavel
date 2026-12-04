const migrationWarning =
  'AI-assisted migration or repair: the proposed changes involve nondeterministic agent judgment. ';
const reviewInstruction = 'Review the actual diff and verification; ';
const applicationWarning =
  'deterministic plan application does not prove the proposed changes are correct.';

export const AI_EFFECT_WARNING =
  `${migrationWarning}${reviewInstruction}${applicationWarning}` as const;
