export const help =
  'Usage: stavel init [repository options] [skill options]\n\n  ' +
  '--profile ID --with FILE   Select content. Add --worklogiq-defaults to prepare pending controls.\n  ' +
  '--target PATH               Select the actual repository.\n  ' +
  '--agent codex,claude-code    Select hosts for this invocation; ' +
  'reuse saved choices otherwise.\n  --skill-scope user|project  User ' +
  'scope by default; project uses the selected target.\n  --user-home ' +
  'PATH            Alternate/isolated user skill anchor, user scope ' +
  'only.\n  --save-selection            Explicitly remember selected ' +
  'hosts in their skill scope.\n  --reset-session             Ignore ' +
  'old answers; clear only the bound cache after success.\n  ' +
  '--answers FILE --name NAME  Aligned compatibility automation; ' +
  'use --with FILE to compose an explicit aligned local philosophy pack request\n  ' +
  'into the repository child before all-child preflight (no network acquisition).\n  ' +
  'applies unless preview/dry-run.\n  --preview                  Show ' +
  'repository and skill children; no writes, including sessions.\n  ' +
  '--dry-run                  Preflight both children without ' +
  'writes.\n  --apply                    Apply the checked combined ' +
  'preview.\n  --plan FILE                Apply a retained compound ' +
  'init preview; generic child plans refuse.\n  --json, ' +
  '--non-interactive   Never prompt; unanswered choices exit ' +
  '2.\n\nInit ensures missing selected skills and preserves ready ' +
  'ones. Stale/modified skills\nrequire explicit skills ' +
  'update/conflict resolution. Both children preflight ' +
  'before\nrepository then skills application. Separate roots are ' +
  'separate transactions, with\nindividual outcomes and owning ' +
  'journals; a later failure does not undo a completed\nchild. Use ' +
  'migration recovery for repository journals and skills recovery ' +
  'for host\njournals. No npm hook, project dependency, Git ' +
  'initialization or host download occurs.\n';
