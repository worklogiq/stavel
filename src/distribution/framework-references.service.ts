import { extractMarkdownLinks } from '@worklogiq/mdcomposer';
import { fileBytes, relativeName } from '../filesystem/filesystem.service.js';
import type { Diagnostic, Distribution } from '../framework.types.js';
import { headingSlugs } from '../markdown/markdown.service.js';
import { assetDelivery } from './asset-delivery.service.js';

/** Resolve offline framework identifiers against this complete distribution, including heading identity. */
export function frameworkReferenceDiagnostics(
  distribution: Distribution,
  name: string,
  text: string,
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  for (const link of extractMarkdownLinks(text)) {
    if (!/^stavel:/i.test(link.destination)) continue;
    try {
      const prefix = 'stavel://framework/';
      if (!link.destination.startsWith(prefix))
        throw new Error('expected stavel://framework/<registered source>');
      const value = link.destination.slice(prefix.length);
      const hash = value.indexOf('#');
      const source = decodeURIComponent(hash < 0 ? value : value.slice(0, hash));
      relativeName(source);
      const asset = distribution.catalog.assets.find((entry) => entry.source === source);
      if (!asset || !assetDelivery(distribution.catalog, asset, 'skill'))
        throw new Error(`unregistered offline framework source: ${source}`);
      const bytes = fileBytes(distribution.root, source);
      if (!bytes) throw new Error(`offline framework source is unavailable: ${source}`);
      if (
        hash >= 0 &&
        !headingSlugs(bytes.toString('utf8')).has(decodeURIComponent(value.slice(hash + 1)))
      )
        throw new Error(`offline framework heading is unavailable: ${value}`);
    } catch (error) {
      diagnostics.push({
        ruleId: 'framework-reference',
        severity: 'error',
        path: name,
        line: link.line,
        message: (error as Error).message,
      });
    }
  }
  return diagnostics;
}
