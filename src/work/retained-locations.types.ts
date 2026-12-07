/** An immutable archive edge; chains retain the prior path and both exact content identities. */
export type RetainedLocationEvent = import('../lifecycle/lifecycle.types.js').ArchiveOrigin & {
  schemaVersion: 1;
  from: { path: string; sha256: string };
  to: { path: string; sha256: string };
  id: string;
};
