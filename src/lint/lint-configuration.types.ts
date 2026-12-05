import type { resolveLintConfiguration } from './lint-configuration.service.js';

export type LintConfiguration = ReturnType<typeof resolveLintConfiguration>;
