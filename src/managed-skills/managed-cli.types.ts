export interface ManagedSkillsCliRequest {
  subcommand?: string;
  values: Record<string, string>;
  flags: Set<string>;
  out: (text: string) => void;
  error?: (text: string) => void;
  ask?: (prompt: string) => Promise<string>;
}
