export const help =
  'Usage: stavel <command> [options]\n\nGuided commands (detect ' +
  'project root; explicit --target always wins):\n  init              ' +
  '       Align repository setup and ensure selected host skills.\n  ' +
  'update                   Refresh saved managed skills from this package.\n  ' +
  'lint [baseline]          Run enabled tools or preview explicit ' +
  'debt capture (--tighten).\n  tracking prepare|references|reconcile ' +
  '--input FILE  Prepare optional issues or reference metadata.\n  ' +
  'tracking export --input FILE --preview   Review a local candidate before reservation.\n  ' +
  'tracking reserve --input FILE --apply --approve DIGEST   Reserve through the designated writer.\n  ' +
  'tracking prepare --operation ID --apply   Review the reserved payload (batch via --input FILE).\n  ' +
  'tracking apply --input FILE --apply --approve DIGEST   Submit through the authorized host.\n  ' +
  'tracking recover --operation ID [--input FILE] [--apply --approve DIGEST]   Never resubmits.\n  ' +
  'tracking discover --local       Show local destinations and available tool bindings.\n  ' +
  'tracking compare --input FILE    Compare authorized evidence without importing.\n  ' +
  'tracking import --input FILE     Preview local import. Apply with --apply --approve DIGEST.\n  ' +
  'migrate resume|rollback --journal FILE   Add --approve DIGEST for reviewed imports.\n  ' +
  'review status|pr --base REF   Inspect the exact local diff. PR review never submits.\n  ' +
  'review pr --base REF [--requested] [--input FILE|-]   Carry local review JSON by file or stdin.\n  ' +
  'review close (protected non-TASK) --base REF --input FILE [--preview|--apply --approve DIGEST]\n  ' +
  'changes review --input FILE --preview|--apply    Record only approved dispositions.\n  ' +
  'changes history --id ID --journal FILE   Check the linked adoption effect.\n  ' +
  'changes adopt --preview --id ID|--all   Show owner routes without execution.\n  ' +
  'changes [explain --id ID|history] [--view all|recommended] [--scope PATH] [--json]\n  ' +
  'capabilities list --status | capabilities inspect --id ID --explain\n  ' +
  'config activate [--scope PATH] [--approve GRANT [--apply] [--dry-run]]   Verify or promote a preset.\n  ' +
  'config status | config edit --answers FILE [--decisions-v2] [--preview|--apply --approve DIGEST]\n  ' +
  'init or config edit [--profile ID] [--worklogiq-defaults]   Review pending controls separately.\n  ' +
  'context [--stage NAME|--mode NAME] [--scope PATH] [--changed --base REF] [--json]\n  ' +
  '  [--intent FILE|--intent-ref ID] [--proposal-ref ID] [--input PACKET] [--owner ID]\n  ' +
  '  [--concept ID] [--text ID --at DIGEST] [--limit COUNT --cursor TOKEN]\n  ' +
  'check --context [--stage NAME]   Evaluate gates separately from context inspection.\n  ' +
  'defect --input FILE [--preview]   Record a mismatch with source, observed and expected.\n  ' +
  'task promote --input FILE [--apply]  Promote one idea, preserving ' +
  'identity and source.\n  task --input FILE        Capture an ' +
  'actionable outcome and acceptance criteria.\n  idea "short ' +
  'thought"     Capture an idea; --owner selects its actual owner ' +
  '(--capability remains supported).\n  hooks inspect|resume|rollback  Inspect local guard ' +
  'setup or recover its activation. Resume and rollback accept --preview or --dry-run.\n  hooks enable|disable ' +
  '--local|--repo  Select checkout-only or committed protection.\n  ' +
  'git -c stavel.allow=true commit|push ...  Explicit exception for ' +
  'that invocation.\n  doctor                   Report findings, then ' +
  'offer a repair preview.\n  help --json [--target PATH] Explain ' +
  'available CLI and agent capabilities.\n  config explain           ' +
  'Explain effective configuration and provenance.\n  ' +
  'philosophies resolve|list [--intent FILE | --intent-ref ID] [--concept ID] [--scope PATH]\n' +
  '  philosophies inspect|adopt|update|status|resume|rollback\n' +
  '    Explicit pack planning and checked recovery; philosophies --help explains inputs.\n  status          ' +
  '         Summarize open initiatives and ideas; --json includes ' +
  'source records.\n  work list|create|complete|update|archive|migrate|apply|recover   ' +
  'Manage selected native work records.\n  work list [--input QUERY.json] [--limit 1..200] [--cursor TOKEN]\n' +
  '    Filter by --work-type, --capability, --id, --status and --archive current|archived|all.\n' +
  '  work complete --id ID [--capability ID] [--preview] [--json]   Mark a TASK done by request.\n' +
  '  work review [--input QUERY.json]    Inspect criteria, evidence and remaining work.\n' +
  '  check --work-query FILE            Check selected work against the same evidence.\n' +
  '  work associations [--input FILE]    Inspect current and historical links offline.\n' +
  '  work associate --input FILE        Preview a local link change. Use --apply [--dry-run].\n' +
  '  work legacy-inventory              Inspect historical sources and unresolved ownership.\n' +
  '  work legacy-interpret --input FILE  Preview a checked record-scoped decision. Use work apply --plan FILE.\n' +
  '  work legacy-preview --input FILE   Check a proposed mapping without changing records.\n' +
  '  artifacts list|plan       Inspect ' +
  'templates or preview owner-aware documents.\n  packet ' +
  'plan|migrate|read|update|close|archive|vibe|supersede    Manage delivery ' +
  'records.\n' +
  '  packet read --diagnose --input FILE [--limit 1..200] [--cursor TOKEN]    Inspect proof only.\n' +
  '  inspect --input DOCUMENT    Compare local metadata and exchange requirements.\n' +
  '  navigation [--target PATH] [--instruction SOURCE] [--dry-run]    Preview audience-safe indexes.\n' +
  '  check --navigation    Check rendered audience boundaries.\n' +
  '  check --input MANIFEST    Include packet evidence diagnostics.\n' +
  '  packet supersede --input FILE    Preview checked replacement. Apply only a reviewed binding.\n' +
  '  work archive --id ID --instruction SOURCE [--capability OWNER]\n' +
  '    [--companion PATH] [--replacement ID] [--preview|--apply]\n' +
  '    Archive standalone work without changing lifecycle status. For multiple\n' +
  '    companions use --input FILE; save previews for apply --plan FILE.\n' +
  '    Recover with migrate resume|rollback --journal FILE.\n  ' +
  'Use --input FILE for structured work/artifact/packet ' +
  'input, --apply to apply\n  a concrete preview, --preview or ' +
  '--dry-run to inspect without target writes.\n  --json and ' +
  '--non-interactive never wait; unresolved input exits 2.\n  ' +
  '--performed-by agent --instruction SOURCE warns about ' +
  'nondeterministic\n  AI-authored migrations/repairs. A ' +
  'deterministic applicator does not prove\n  that an AI-authored ' +
  'transformation is deterministic or correct. The flag describes authorship,\n' +
  '  not agent invocation of an implemented deterministic work operation.\n\nRead-only discovery ' +
  'and planning:\n  inspect --target PATH [--track ' +
  'greenfield|existing|research]\n  questions --target PATH ' +
  '[--answers FILE] [--track TRACK]\n  plan --target PATH --name NAME ' +
  '--track TRACK --mode bootstrap|adopt|migrate --answers FILE\n  ' +
  'check --target PATH [--framework-path RELATIVE] [--managed-only]\n ' +
  ' verify --plan FILE\n\nApplying an aligned plan:\n  apply --plan ' +
  'FILE [--target PATH] [--preview|--dry-run]\n    Plans are bound to their ' +
  'original repository folder. --target must match;\n    it validates ' +
  'the destination and does not retarget a plan or its recovery ' +
  'journal.\n  init --target PATH --name NAME --track TRACK --answers ' +
  'FILE [--dry-run]\n  migrate plan <plan options>\n  migrate apply ' +
  '--plan FILE [--preview|--dry-run]\n  migrate resume --target PATH --journal ' +
  'FILE\n  migrate rollback --target PATH --journal FILE\n    ' +
  'Migration recovery refuses --preview and --dry-run. Retain the journal.\n\nPackaging:\n ' +
  ' export-skill --output PATH [--preview|--dry-run]\n  skills ' +
  'inspect|install|ensure|update|remove|resume|rollback\n    --agent ' +
  'codex,claude-code [--scope user|project] [--user-home PATH]\n    ' +
  '[--target PATH] [--save-selection] [--preview|--dry-run] ' +
  '[--json]\n  skills --help            Standalone setup, sealed ' +
  'plans and explicit recovery.\n\nAgent workflows (through the skill; ' +
  'these are not CLI execution subcommands):\n  PHILOSOPHY   Update ' +
  'the relevant philosophy and navigation with evidence.\n' +
  '  DEFECT       Capture observed and expected behavior for independent retest.\n  TASK      ' +
  '   Register actionable intent; capture does not start ' +
  'implementation.\n  EXPERIMENT   Standalone experiments, proofs of ' +
  'concept and bounded learning.\n  EXPLORE      Discuss requirements ' +
  'and understand the codebase; capture recon.\n  DESIGN       Turn ' +
  'exploration, experiments or VIBE output into design docs.\n  PLAN  ' +
  '       Turn a design into execution slices.\n  EXECUTE      Carry out ready slices using STRICT MODE ' +
  'automatically.\n  VIBE         Combine the activities, documenting ' +
  'as you go and honoring philosophies.\n  REVIEW       Check actual ' +
  'results and close the execution scope.\nExternal stories remain valid inputs.\nDirect STRICT MODE remains ' +
  'available. The CLI plan command above prepares\nadoption/migration ' +
  'operations; it does not run the agent PLAN workflow.\n\nPackaged ' +
  'tools:\n  rules list               List available versioned rule ' +
  'modules.\n  docs <mdcomposer args>   Run the bundled Markdown CLI; ' +
  'use docs --help.\n\nOptions:\n  --source-root PATH       Explicit ' +
  'package asset root (normally auto-detected).\n  --framework-path ' +
  'REL     Relocate adopted internal framework docs within target.\n  ' +
  '--scope ID_OR_PATH       Select declared capability/source policy ' +
  'for read/workflow commands.\n  --skill-scope user|project  Select ' +
  'init skill placement (user by default).\n  --upgrade-baseline      ' +
  ' Explicit aligned migrate operation to selected package ' +
  'defaults.\n  --configuration-home root|directory   Select the ' +
  'supported policy representation.\n  --answers FILE           JSON ' +
  'answers plus alignment.confirmed=true and the actual instruction ' +
  'reference.\n  --dry-run                Preflight without creating ' +
  'files or directories.\n  --managed-only           Check ' +
  'manifest-owned files plus framework integrity.\n  --progress       ' +
  '        Report inspection scan progress to stderr.\n  --version, ' +
  '-v, --v       Print the installed package version.\n  --help, -h   ' +
  '            Show help.\n\nDiscovery/questions/plan print JSON to ' +
  'stdout and never generate target files.\nSkill invocation: /stavel ' +
  'in Claude Code; $stavel or an @stavel skill mention in ' +
  'Codex.\nGeneration requires all applicable required decisions and ' +
  'user alignment. Existing\nauthorization counts; silence and ' +
  'preselected UI options are not answers.\nTools do not run ' +
  'application code, install packages, commit, push or contact ' +
  'services.\nAligned selected hook setup may modify owned local hook ' +
  'assets and local hooks config.\nInspection reads bounded local Git ' +
  'history when available and reports its limits.\nChecks validate ' +
  'structural properties; document acceptance and application ' +
  'semantics require review.\n' +
  'Windows: inspect command precedence and policy first. If a shim is blocked,\n' +
  'use a permitted absolute Node path and the complete package or skill entry.\n';
