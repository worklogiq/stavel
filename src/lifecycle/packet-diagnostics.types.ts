export interface PacketDiagnosticOptions {
  limit?: number;
  cursor?: string;
  /** Resolved context supplied by the caller. Null denotes a missing binding. */
  revisions?: Array<{
    kind: 'governing' | 'pack' | 'question' | 'policy';
    id: string;
    consumers?: string[];
    expected: string | null;
    observed: string | null;
  }>;
}

export type PacketStatus =
  | 'verified'
  | 'different'
  | 'absent'
  | 'unsafe'
  | 'unreadable'
  | 'unsupported'
  | 'unknown'
  | 'unavailable'
  | 'observed';

export interface PacketFinding {
  producer: string;
  scope: 'slice' | 'packet';
  role: string;
  roles: string[];
  locator: string;
  reference: string;
  algorithm: 'sha256';
  expected: string | null;
  observed: string | null;
  status: PacketStatus;
  consumers: string[];
  direct: string[];
  transitive: string[];
  next: string;
  representation?: string;
}

export interface PacketDiagnostics {
  /** Integrity diagnostics alone cannot establish authorization or readiness. */
  ok: boolean;
  packetId: string | null;
  inventory: string;
  total: number;
  failures: number;
  nextCursor?: string;
  findings: PacketFinding[];
}
