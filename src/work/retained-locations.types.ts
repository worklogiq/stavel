/** An immutable archive edge; chains retain the prior path and both exact content identities. */
export interface RetainedLocationEvent {
  schemaVersion: 1;
  packetId: string;
  from: { path: string; sha256: string };
  to: { path: string; sha256: string };
  id: string;
}
