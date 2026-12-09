const repositoryLicenseNotice =
  'Stavel framework license notice\n\n' +
  'The MIT license below applies only to material originating in the Stavel framework distribution. ' +
  'It does not grant rights in adopter-authored, inherited private, or other third-party material. ' +
  'Installed-file tracking does not establish ownership or license for an entire consumer document. ' +
  'Other material retains its own ownership and license notices.\n\n';

/** Repository delivery qualifies scope while retaining the complete original distribution bytes. */
export function repositoryFrameworkLicense(source: Buffer): Buffer {
  return Buffer.concat([Buffer.from(repositoryLicenseNotice, 'utf8'), source]);
}
