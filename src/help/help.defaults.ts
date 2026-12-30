export const commands: Array<[string, string, string[], string]> = [
  [
    'help',
    'Explain CLI commands and agent workflows; general help needs no adopted repository.',
    [],
    'stavel help --json',
  ],
  [
    'init',
    'Align repository setup and ensure explicitly selected or saved ' +
      'host skills; preview both domains without session writes.',
    [],
    'stavel init --agent codex --preview',
  ],
  [
    'defect',
    'Preserve a reported mismatch without starting work. Use null for unknown observed or expected behavior.',
    [],
    'stavel defect --input defect.json --preview',
  ],
  [
    'task',
    'Capture actionable outcomes/acceptance or promote one existing ' +
      'idea without duplicating identity.',
    ['promote'],
    'stavel task --input task.json --preview',
  ],
  [
    'changes',
    'Discover changes, review selected decisions and preview adoption. Owner actions remain separate.',
    ['explain', 'history', 'review', 'adopt'],
    'stavel changes --view all --json',
  ],
  [
    'review',
    'Review the full PR diff. Use --requested for a request and --input - to replay local findings.',
    ['status', 'pr', 'close'],
    'stavel review pr --base main --requested --json',
  ],
  [
    'capabilities',
    'Inspect available capabilities and effective status.',
    ['list', 'inspect'],
    'stavel capabilities list --status',
  ],
  [
    'context',
    'Inspect engineering intent, governing guidance, roles, work, evidence and stage readiness without writes.',
    [],
    'stavel context --stage design --json',
  ],
  [
    'tracking',
    'Compare and import issues or review a designated writer operation through a qualified host.',
    [
      'discover',
      'compare',
      'import',
      'export',
      'reserve',
      'prepare',
      'apply',
      'recover',
      'references',
      'reconcile',
    ],
    'stavel tracking prepare --input issue.json',
  ],
  [
    'lint',
    'Run enabled optional tools; capture/tighten reviewed debt explicitly.',
    ['baseline'],
    'stavel lint --target .',
  ],
  [
    'idea',
    'Capture original idea text and register it in capability-owned ' +
      'work without an execution plan.',
    [],
    'stavel idea "Add an export view" --capability cli',
  ],
  [
    'hooks',
    'Inspect/recover guards, select local or repository protection, or ' +
      'use git -c stavel.allow=true for one invocation.',
    ['inspect', 'enable', 'disable', 'resume', 'rollback'],
    'stavel hooks inspect',
  ],
  ['doctor', 'Report mechanical findings and offer a bounded repair preview.', [], 'stavel doctor'],
  [
    'config',
    'Explain effective repository configuration and provenance.',
    ['explain', 'status', 'edit'],
    'stavel config explain',
  ],
  [
    'philosophies',
    'Resolve governing intent and applicable concepts or preview checked pack adoption. ' +
      'Status verifies local pinned integrity offline, without upstream queries.',
    ['resolve', 'list', 'inspect', 'adopt', 'update', 'status', 'resume', 'rollback'],
    'stavel philosophies inspect --source-root ./pack --json',
  ],
  [
    'status',
    'Read a concise summary of open initiatives and ideas; --json ' +
      'includes declared records and source hashes.',
    [],
    'stavel status --target .',
  ],
  [
    'work',
    'Read all records or filter work list with --input, --limit and --cursor. Manage the selected work backend.',
    [
      'list',
      'review',
      'legacy-inventory',
      'legacy-preview',
      'legacy-interpret',
      'associations',
      'associate',
      'create',
      'update',
      'archive',
      'migrate',
      'apply',
      'recover',
    ],
    'stavel work list',
  ],
  [
    'artifacts',
    'List selectable artifacts and invocation templates. Preview owner requirements before rendering.',
    ['list', 'plan'],
    'stavel artifacts list',
  ],
  [
    'packet',
    'Prepare/read delivery packets, update records, verify closure and ' +
      'archive, checkpoint or supersede reviewed pending work.',
    ['plan', 'migrate', 'read', 'update', 'close', 'archive', 'vibe', 'supersede'],
    'stavel packet plan --input packet-input.json',
  ],
  [
    'navigation',
    'Preview audience-aware indexes and rendered links. Use check --navigation for diagnostics.',
    [],
    'stavel navigation --target . --dry-run',
  ],
  [
    'inspect',
    'Read repository evidence, capability declarations and ownership gaps without running application code.',
    [],
    'stavel inspect --target .',
  ],
  [
    'questions',
    'List applicable adoption questions and unresolved answers.',
    [],
    'stavel questions --target .',
  ],
  [
    'plan',
    'Prepare an aligned adoption or migration plan; this is distinct from agent PLAN.',
    [],
    'stavel plan --target . --name Example --track greenfield --mode ' +
      'bootstrap --answers answers.json',
  ],
  [
    'check',
    'Run configured structural checks; success does not prove application semantics.',
    [],
    'stavel check --target .',
  ],
  [
    'verify',
    'Verify a saved plan against actual filesystem state.',
    [],
    'stavel verify --plan plan.json',
  ],
  [
    'apply',
    'Apply or dry-run an aligned hash-checked plan.',
    [],
    'stavel apply --plan plan.json --dry-run',
  ],
  [
    'migrate',
    'Prepare/apply or recover a reviewed repository migration.',
    ['plan', 'apply', 'resume', 'rollback'],
    'stavel migrate apply --plan plan.json --dry-run',
  ],
  [
    'export-skill',
    'Export the complete portable skill and bundled tools.',
    [],
    'stavel export-skill --output exported-skill --dry-run',
  ],
  [
    'update',
    'Refresh selected complete managed skills from the executing package; ' +
      'equivalent to skills update, without npm upgrades or repository migration.',
    [],
    'stavel update --preview',
  ],
  [
    'skills',
    'Inspect or explicitly install, ensure, update, remove and recover ' +
      'complete managed skills before adoption; user scope is default.',
    ['inspect', 'install', 'ensure', 'update', 'remove', 'resume', 'rollback'],
    'stavel skills install --agent codex,claude-code --save-selection',
  ],
  ['rules', 'List available versioned policy rule modules.', ['list'], 'stavel rules list'],
  [
    'docs',
    'Run the bundled mdcomposer CLI; its own help describes supported operations.',
    [],
    'stavel docs --help',
  ],
];

export const modes: Array<[string, string, string, string[]]> = [
  [
    'defect',
    'DEFECT',
    'Register reported defects and verify closure independently.',
    ['A concrete mismatch and source. Preserve uncertainty and evidence.'],
  ],
  [
    'task',
    'TASK',
    'Capture actionable outcomes and acceptance with stable registered identity.',
    ['Actual request, outcome, acceptance and owner; capture does not start execution.'],
  ],
  [
    'philosophy',
    'PHILOSOPHY',
    'Update relevant philosophy documents and their navigation.',
    ['Actual requested principle, relevant philosophy/index and acceptance source.'],
  ],
  [
    'idea',
    'IDEA',
    'Quickly capture a thought and register it for later exploration, design or planning.',
    [
      'An adopted target and resolvable capability/feature owner; no ' +
        'design or story questionnaire.',
    ],
  ],
  [
    'experiment',
    'EXPERIMENT',
    'Standalone experiments, proofs of concept and bounded learning.',
    [
      'A bounded question or learning objective; experiments do not ' +
        'silently change production contracts.',
    ],
  ],
  [
    'explore',
    'EXPLORE',
    'Clarify requirements and understand the codebase; capture evidence and recon.',
    ['The user task and relevant repository instructions.'],
  ],
  [
    'design',
    'DESIGN',
    'Turn exploration, experiments, stories or VIBE output into design documents.',
    ['Actual scope, canonical owners and unresolved material choices.'],
  ],
  [
    'plan',
    'PLAN',
    'Turn a selected design into coherent execution slices.',
    ['Use the selected design and review policy as configured.'],
  ],
  [
    'execute',
    'EXECUTE',
    'Carry out ready selected slices using STRICT MODE automatically.',
    [
      'Authorized scope, accepted design/review or explicit exception, ' +
        'ready slices and verification.',
    ],
  ],
  [
    'vibe',
    'VIBE',
    'Combine applicable activities while recording decisions and honoring philosophies.',
    ['Task authority and contemporaneous owner records; preserve accepted requirements.'],
  ],
  [
    'review',
    'REVIEW',
    'Assess actual results, philosophies and evidence; close the requested scope.',
    ['Actual implementation/check evidence and explicit open limitations.'],
  ],
  [
    'strict',
    'STRICT MODE',
    'Preserve implementation fidelity, required mechanisms and independent verification.',
    [
      'Task authority and the applicable requirements/design; strictness ' +
        'does not grant permission.',
    ],
  ],
];
