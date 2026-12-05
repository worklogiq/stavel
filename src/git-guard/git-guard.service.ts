export {
  preflightGitGuardActivation,
  verifyGitGuardActivation,
} from './activation-preflight.service.js';
export { activateGitGuards } from './activation.service.js';
export { planRepositoryGitGuards, setLocalGitGuards } from './controls.service.js';
export { gitProtectionPolicy, validateGitGuardActivation } from './git-guard.schema.js';
export type {
  GitGuardActivation,
  GitGuardActivationResult,
  GitGuardInspection,
  GitGuardInstallPlan,
  GitGuardIssue,
  GitProtectionPolicy,
} from './git-guard.types.js';
export { runGitHook } from './hook.service.js';
export { inspectGitGuards } from './inspection.service.js';
export { augmentGitGuardPlan, planGitGuardInstallation } from './installation.service.js';
export { recoverGitGuardInstallation } from './recovery.service.js';
