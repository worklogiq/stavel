# Historical mdcomposer snapshots

Current builds use the exact public npm development dependency @worklogiq/mdcomposer 0.2.0. These three historical archives are retained to reproduce their original revisions and support rollback.

| Artifact | Package | Source revision | SHA-256 |
| --- | --- | --- | --- |
| worklogiq-mdcomposer-0.1.0-d5bd0b7.tgz | @worklogiq/mdcomposer 0.1.0 | [d5bd0b7b73a4ed14793cda379eb28228082787ab](https://github.com/worklogiq/mdcomposer/commit/d5bd0b7b73a4ed14793cda379eb28228082787ab) | 6ea7d0aabaa953036b720cd350a0b4190152755f7d0ca4a6d793c321f8376415 |
| worklogiq-mdcomposer-0.1.1-platform.0.tgz | @worklogiq/mdcomposer 0.1.1-platform.0 (recovery) | M1 local candidate described in the snapshot contract | a050e546c5985353019c40188568168301d29ebc96e83772d955f0dec141ff04 |
| worklogiq-mdcomposer-0.1.1-platform.1.tgz | @worklogiq/mdcomposer 0.1.1-platform.1 (recovery) | [2cd412df2f49c6a28e181091ff1a1e9e4aceccff](https://github.com/worklogiq/mdcomposer/commit/2cd412df2f49c6a28e181091ff1a1e9e4aceccff) | 9b26cd31ff5d0df2c51991893542d09684ffc69f0c0d688d1230be6b9b1fef02 |

These npm pack artifacts include MIT and third-party notices. Keep their original bytes and matching lockfiles available for historical builds. See the [dependency contract](../../docs/internal/product/contracts/distribution/dependency-snapshots.contract.md) for recovery and retention. The current published dependency and bundled runtime do not read these archives.
