export {
  artifactBaselineDefinitions,
  loadArtifactCatalog,
  queryArtifacts,
} from './artifact/artifact-catalog.service.js';
export { suggestArtifactOwners } from './artifact/artifact-ownership.service.js';
export { createArtifactPlan, previewArtifacts } from './artifact/artifact-preview.service.js';
export { renderArtifactTemplate } from './artifact/artifact-rendering.service.js';
export type {
  ArtifactCatalog,
  ArtifactDefinition,
  ArtifactDefinitions,
  ArtifactOmission,
  ArtifactOwner,
  ArtifactPreview,
  ArtifactPreviewOptions,
  ArtifactQueryOptions,
  ArtifactQuestion,
  ArtifactResolution,
  ArtifactSection,
  ArtifactSelection,
  RenderArtifactTemplateOptions,
  RenderedArtifactTemplate,
} from './artifact/artifact.types.js';
export { checkRepository } from './checking/checking.service.js';
export { packagedConfigurationDefinitions } from './configuration/configuration-definitions.service.js';
export {
  CONFIGURATION_ENTRYPOINT,
  ownConfigurationValue,
} from './configuration/configuration-schema.service.js';
export {
  directoryConfigurationFiles,
  plannedRepositoryConfiguration,
} from './configuration/configuration-serialization.service.js';
export {
  augmentDocumentationTaxonomy,
  configurationDecisionOverrides,
  mergeConfigurationOverrides,
} from './configuration/configuration-values.service.js';
export type {
  ConfigurationAmendment,
  ConfigurationCollection,
  ConfigurationDecision,
  ConfigurationDefinition,
  ConfigurationDefinitions,
  ConfigurationOrigin,
  ConfigurationOwner,
  ConfigurationScope,
  ResolveRepositoryConfigurationOptions,
  ResolvedRepositoryConfiguration,
} from './configuration/configuration.types.js';
export { resolveRepositoryConfiguration } from './configuration/repository-configuration.service.js';
export { locateDistribution } from './distribution/distribution.service.js';
export { diagnoseRepository } from './doctor/diagnosis.service.js';
export type { DoctorReport, Finding } from './doctor/doctor.types.js';
export { previewRepairs } from './doctor/repair.service.js';
export { annotateEffects, bindPlanInputs, mutationPlan } from './effects/effects.service.js';
export type { MutationChange, MutationPlanOptions } from './effects/effects.types.js';
export { sourceInventory } from './effects/source-inventory.service.js';
export type { SourceInventory } from './framework.types.js';
export { AI_EFFECT_WARNING, effectProvenance } from './effects/provenance.service.js';
export { assembleSkillExport } from './export/assembly.service.js';
export { exportSkill } from './export/export.service.js';
export { assembleManagedSkillExport } from './export/managed-export.service.js';
export {
  Refused,
  assertNoLinks,
  canonicalPath,
  contained,
  digest,
  fileBytes,
  fileHash,
  jsonText,
  posix,
  readJson,
  relativeName,
  repositoryFiles,
  targetRoot,
  validateDestinations,
  walkFiles,
  writeExclusive,
} from './filesystem/filesystem.service.js';
export type {
  Alignment,
  AnswerRecord,
  AnswersDocument,
  Asset,
  AssetCatalog,
  CheckResult,
  CreatePlanOptions,
  Diagnostic,
  Distribution,
  FileTransition,
  FrameworkConfig,
  Inspection,
  MigrationJournal,
  MigrationPlan,
  NamingCase,
  NamingConvention,
  OperationKind,
  PlanOperation,
  Question,
  QuestionsResult,
  RepositoryFile,
  Severity,
  StoryConfig,
  TestLayout,
  TestLayoutEvidence,
  TestingConfig,
  Track,
} from './framework.types.js';
export {
  preflightGitGuardActivation,
  verifyGitGuardActivation,
} from './git-guard/activation-preflight.service.js';
export { activateGitGuards } from './git-guard/activation.service.js';
export { planRepositoryGitGuards, setLocalGitGuards } from './git-guard/controls.service.js';
export { gitProtectionPolicy, validateGitGuardActivation } from './git-guard/git-guard.schema.js';
export type {
  GitGuardActivation,
  GitGuardActivationResult,
  GitGuardInspection,
  GitGuardInstallPlan,
  GitGuardIssue,
  GitProtectionPolicy,
} from './git-guard/git-guard.types.js';
export { runGitHook } from './git-guard/hook.service.js';
export { inspectGitGuards } from './git-guard/inspection.service.js';
export { augmentGitGuardPlan, planGitGuardInstallation } from './git-guard/installation.service.js';
export { recoverGitGuardInstallation } from './git-guard/recovery.service.js';
export {
  applyDecisionSessionReset,
  clearDecisionSession,
  describeDecisionSessionReset,
  preflightDecisionSessionReset,
  readDecisionSession,
  saveDecisionSession,
  sessionDirectory,
  sessionFile,
} from './guided/decision-session.service.js';
export { prepareGuidedInit as guidedInit, prepareGuidedInit } from './guided/guided.service.js';
export type {
  Ask,
  DecisionSessionReset,
  GuidedInitOptions,
  GuidedInitResult,
  ScopeResult,
} from './guided/guided.types.js';
export { discoverScope } from './guided/scope.service.js';
export { effectiveHelp } from './help/help.service.js';
export type { EffectiveHelp, HelpCapability } from './help/help.types.js';
export { captureIdea } from './idea/application.service.js';
export type { IdeaCaptureOptions, IdeaCaptureResult, IdeaQuestion } from './idea/idea.types.js';
export { planIdeaCapture } from './idea/planning.service.js';
export { applyInitOrchestration } from './initialization/init-orchestration.service.js';
export type {
  InitChildResult,
  InitFinding,
  InitOrchestrationInspection,
  InitOrchestrationOptions,
  InitOrchestrationPlan,
  InitOrchestrationPreparation,
  InitOrchestrationResult,
  InitQuestion,
} from './initialization/init-orchestration.types.js';
export {
  augmentInitializationPlan,
  initializationProduct,
} from './initialization/initialization.service.js';
export type {
  InitializationGap,
  InitializationReadiness,
} from './initialization/initialization.types.js';
export { inspectInitOrchestration } from './initialization/orchestration-inspection.service.js';
export { planInitOrchestration } from './initialization/orchestration-planning.service.js';
export { preflightInitOrchestration } from './initialization/orchestration-validation.service.js';
export { initializationReadiness } from './initialization/readiness.service.js';
export {
  missingPinnedAssets,
  previewInitializationCompletion,
} from './initialization/restoration.service.js';
export type { ScanProgress } from './inspection/inspection.types.js';
export { loadManifest } from './inspection/manifest.service.js';
export { expandAnswers } from './inspection/question-answers.service.js';
export { alignedDecisions, getQuestions } from './inspection/questions.service.js';
export { inspectRepository } from './inspection/repository-inspection.service.js';
export {
  createTrackedIssue,
  planExternalReferences,
  planIssueReceiptReconciliation,
  prepareIssueDraft,
  validateExternalReferences,
} from './issue-tracking/issue-tracking.service.js';
export type {
  ExternalIssueReference,
  IssueDraft,
  IssueTrackingPolicy,
} from './issue-tracking/issue-tracking.types.js';
export type {
  ArchiveReferenceEvent,
  DeliverySlice,
  ExecutionCheck,
  PacketManifest,
  ProvisionalPacketMapping,
  ProvisionalSliceMapping,
  SliceExecution,
  SourceReference,
} from './lifecycle/lifecycle.types.js';
export type { SourcePreparation, SourceReadResult } from './lifecycle/source-reference.types.js';
export {
  evidenceLocator,
  evidenceObjectPath,
  evidenceSection,
  prepareSourceReference,
  readSourceReference,
  validateSourceReference,
} from './lifecycle/source-reference.service.js';
export { preflightSourceReferences } from './effects/source-preconditions.service.js';
export { planPacketArchive } from './lifecycle/packet-archive.service.js';
export { planPacketMigration } from './lifecycle/packet-migration.service.js';
export { planExecutionPacket } from './lifecycle/packet-planning.service.js';
export { readExecutionPacket } from './lifecycle/packet-reading.service.js';
export { planSliceTransition } from './lifecycle/slice-transition.service.js';
export { planVibeCheckpoint } from './lifecycle/vibe-checkpoint.service.js';
export { resolveLintConfiguration } from './lint/lint-configuration.service.js';
export { lintRepository, planLintBaseline } from './lint/lint.service.js';
export type {
  LintBaseline,
  LintBaselineOptions,
  LintOptions,
  LintResult,
} from './lint/lint.types.js';
export {
  planManagedSkillChoices,
  readManagedSkillChoices,
} from './managed-skills/choices.service.js';
export { inspectManagedSkills } from './managed-skills/inspection.service.js';
export { applyManagedSkills } from './managed-skills/managed-skills.service.js';
export type {
  ManagedSkillChoices,
  ManagedSkillHost,
  ManagedSkillInstallation,
  ManagedSkillReceipt,
  ManagedSkillScope,
  ManagedSkillsInspection,
  ManagedSkillsOptions,
  ManagedSkillsPlan,
} from './managed-skills/managed-skills.types.js';
export { planManagedSkills } from './managed-skills/planning.service.js';
export {
  readManagedSkillsRecovery,
  recoverManagedSkills,
} from './managed-skills/recovery.service.js';
export { headingSlugs, markdownLinks, rewriteMarkdownLinks } from './markdown/markdown.service.js';
export {
  applyPlan,
  readMigrationRecoveryContext,
  resumeMigration,
  rollbackMigration,
  verifyPlan,
} from './migration/migration.service.js';
export { preflightPlan } from './migration/preflight.service.js';
export {
  documentFilename,
  fixedFilenames,
  identifier,
  renameDocument,
} from './naming/naming.service.js';
export { validateAnswers } from './planning/answers.schema.js';
export { configurationForAnswers } from './planning/configuration.mapper.js';
export { planDigest } from './planning/plan-digest.service.js';
export { validatePlan } from './planning/plan-validation.service.js';
export { DEFAULT_ENTRYPOINTS } from './planning/planning.defaults.js';
export { createPlan } from './planning/planning.service.js';
export type { PlanningOptions } from './planning/planning.types.js';
export { validateDocumentFilename } from './rules/document-naming.rule.js';
export { checkPolicy } from './rules/registry.service.js';
export { captureTask, planTaskCapture } from './task/capture.service.js';
export { planTaskPromotion } from './task/promotion.service.js';
export type { TaskCaptureOptions } from './task/task.types.js';
export {
  effectiveTestingLayout,
  inspectTestLayout,
  recommendTestingLayout,
  resolveTestingConfig,
} from './testing/testing.service.js';
export type {
  EffectiveTestingLayout,
  TestingLayoutRecommendation,
  TestingRecommendationSource,
} from './testing/testing.types.js';
export { applyWorkPlan, bindWorkPlanInputs, recoverWork } from './work/application.service.js';
export { composeWorkCreate, composeWorkUpdate } from './work/composition.service.js';
export { workOptionsForConfiguration } from './work/configuration.service.js';
export { planWorkCreate } from './work/creation.service.js';
export { planWorkMigration } from './work/migration.service.js';
export { readWork } from './work/reader.service.js';
export { summarizeWork } from './work/summary.service.js';
export { planWorkUpdate } from './work/update.service.js';
export { planWorkArchive } from './work/archive.service.js';
export { inspectPhilosophyPack } from './philosophies/philosophy-packs.service.js';
export { acquirePhilosophySource } from './philosophies/philosophy-acquisition.service.js';
export { planPhilosophyPack } from './philosophies/philosophy-planning.service.js';
export { PhilosophyReviewRequired } from './philosophies/philosophy-review.service.js';
export { inspectPhilosophyStatus } from './philosophies/philosophy-status.service.js';
export type {
  PhilosophyPackSource,
  LockedPhilosophyPack,
  LockedPhilosophyProfile,
  PhilosophyAcquisitionOptions,
  PhilosophyAcquisitionResult,
  PhilosophyConsumerLock,
  PhilosophyPackPlanningOptions,
  PhilosophyAdoptionRequest,
  PhilosophyPackPlanningResult,
  PhilosophyReviewProposal,
  PhilosophyStatusReport,
} from './philosophies/philosophy-planning.types.js';
export type {
  PhilosophyPackDocument,
  PhilosophyPackManifest,
  PhilosophyPackInspection,
  PhilosophyPackInspectionOptions,
  PhilosophyConfiguration,
} from './philosophies/philosophy-packs.types.js';
export type {
  WorkArchiveInput,
  WorkArchiveOptions,
  WorkArchiveFacts,
} from './work/archive.types.js';
export type {
  WorkApplyResult,
  WorkCapability,
  WorkChange,
  WorkComposition,
  WorkCreateInput,
  WorkItem,
  WorkOptions,
  WorkPlan,
  WorkRegistry,
  WorkReport,
  WorkSource,
  WorkSummary,
  WorkSummaryItem,
  WorkUpdateInput,
} from './work/work.types.js';
