export type SkillExportOptions = { sourceRoot?: string };

export type AssembledSkillExport = {
  root: string;
  version: string;
  profileVersion: string;
  files: Map<string, Buffer>;
  inputs: Record<string, string | null>;
  fingerprint: string;
};

export type ExportSkillOptions = { output: string; sourceRoot?: string; dryRun?: boolean };

export type SkillExportResult = {
  ok: true;
  output: string;
  created: string[];
  reused: string[];
};
