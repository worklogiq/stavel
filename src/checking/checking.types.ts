import type { ConfigurationAmendment } from '../configuration/configuration.types.js';
import type { FrameworkConfig } from '../framework.types.js';

export type CheckRepositoryOptions = {
  root: string;
  config?: FrameworkConfig;
  frameworkPath?: string;
  sourceRoot?: string;
  scope?: string;
  taskAmendments?: ConfigurationAmendment[];
  managedOnly?: boolean;
};
