import type { ConfigurationAmendment } from '../configuration/configuration.types.js';
import type { FrameworkConfig } from '../framework.types.js';

export type CheckRepositoryOptions = {
  context?: Omit<
    import('../inspection/engineering-context.types.js').EngineeringContextOptions,
    'root' | 'sourceRoot' | 'scope'
  >;
  root: string;
  config?: FrameworkConfig;
  frameworkPath?: string;
  sourceRoot?: string;
  scope?: string;
  taskAmendments?: ConfigurationAmendment[];
  managedOnly?: boolean;
  packetManifest?: string;
  navigation?: boolean;
  work?: import('../work/work.types.js').WorkQuery;
};
