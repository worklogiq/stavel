# Prepublication package snapshot

The user deferred npm publication and its CI/CD publishing pipeline. This archive makes source-checkout builds reproducible until that release work is completed.

| Artifact | Package | Source revision | SHA-256 |
| --- | --- | --- | --- |
| worklogiq-mdcomposer-0.1.0-d5bd0b7.tgz | @worklogiq/mdcomposer 0.1.0 | [d5bd0b7b73a4ed14793cda379eb28228082787ab](https://github.com/worklogiq/mdcomposer/commit/d5bd0b7b73a4ed14793cda379eb28228082787ab) | 6ea7d0aabaa953036b720cd350a0b4190152755f7d0ca4a6d793c321f8376415 |
| worklogiq-mdcomposer-0.1.1-platform.0.tgz | @worklogiq/mdcomposer 0.1.1-platform.0 (recovery) | M1 local candidate described in the snapshot contract | a050e546c5985353019c40188568168301d29ebc96e83772d955f0dec141ff04 |
| worklogiq-mdcomposer-0.1.1-platform.1.tgz | @worklogiq/mdcomposer 0.1.1-platform.1 (selected) | [2cd412df2f49c6a28e181091ff1a1e9e4aceccff](https://github.com/worklogiq/mdcomposer/commit/2cd412df2f49c6a28e181091ff1a1e9e4aceccff) | 9b26cd31ff5d0df2c51991893542d09684ffc69f0c0d688d1230be6b9b1fef02 |

Generated with npm pack from validated mdcomposer source. MIT and third-party notices are included inside the package. package-lock.json also verifies the archive's SHA-512 integrity during npm ci. The framework bundles its runtime closure; this snapshot is a development dependency and is excluded from its published artifact.

See the [snapshot contract](../../docs/internal/product/contracts/distribution/dependency-snapshots.contract.md) for refresh and removal instructions. The manifest and lock select platform.1. The older archives remain referenced historical/recovery inputs; remove them only through deliberate disposition of those references. December 9 qualification rebuilt clean mdcomposer source at the selected commit: its ESM, CommonJS and CLI bytes exactly match platform.1, and all 60 tests passed. The consumer's new Stavel configuration is outside mdcomposer's package files and changes no runtime or package version.
