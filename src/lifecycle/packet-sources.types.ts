import type { MutationChange } from '../effects/effects.types.js';
import type { PacketManifest } from './lifecycle.types.js';

export interface PacketSourceOptions {
  root: string;
  designs: string[];
  review?: PacketManifest['review'];
  versioned: boolean;
  retainSources?: boolean;
}

export interface PreparedPacketSources {
  designs: PacketManifest['designs'];
  review: PacketManifest['review'];
  inputs: Record<string, string | null>;
  changes: MutationChange[];
}
