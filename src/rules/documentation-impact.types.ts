export interface ImpactMapping {
  domain: string;
  source: string[];
  docs: string[];
}

export interface DocsAttestation {
  filePath: string;
  domains: string[];
  fields: Record<string, string>;
  errors: string[];
}

export interface ImpactOptions {
  mappings?: ImpactMapping[];
  attestations?: DocsAttestation[];
  ignored?: string[];
  servedDocs?: string[];
  strict?: boolean;
  requireChangesetForServedDocs?: boolean;
}
