# Holygrail — Usage & Developer Guide

This document is a detailed, standalone alternative to the project `README.md`. It explains how to install, run, extend, and publish the `holygrail` CLI scanner (the Vibecoding Holygrail project).

> Quick note: paths and commands below assume you're in the project root directory (the repository root) and using `zsh` on macOS or Linux.

## Table of contents

- Installation
- Quick Start
- CLI Usage & Flags
- Output Format (JSON schema & example)
- Checks and Categories
- Plugin API (how to write/load plugins)
- Scoring & Severity
- Examples and Walkthrough
- Publishing & Versioning
- Contributing
- Troubleshooting & Common Issues

## Installation

You can run `holygrail` in several ways:

- Using `npx` (run latest published package without installing):

```bash
npx @autorel/holygrail --path ./my-project
```

- Install globally (so `holygrail` is available on your PATH):

```bash
npm install -g @autorel/holygrail
holygrail --path ./my-project
```

- As a devDependency in a repo (for CI):

```bash
npm install --save-dev @autorel/holygrail
npx holygrail --path . --json
```

If you're running locally from source (the repository), use:

```bash
npm install
node ./bin/holygrail.js --path examples --no-docker --json
```

## Quick Start

Scan the `examples/` folder included with this repository and produce a JSON report:

```bash
node ./bin/holygrail.js -p examples --no-docker --json
# Output: a printed summary and a `holygrail-report.json` in the current directory
```

Interpretation:
- The CLI prints a colorized summary with pass/warn/fail markers and a final numeric score.
- It also writes `holygrail-report.json` with structured findings suitable for CI processing.

## CLI Usage & Flags

Usage (basic):

```bash
holygrail [options]
```

Important flags:

- `-p, --path <path>`: Path to the project to scan. Defaults to `.`
- `--json`: Print full JSON report to stdout and write `holygrail-report.json`
- `--no-docker`: Skip attempting Docker build or Docker-based checks
- `--categories <list>`: Comma-separated list of categories to run (e.g. `code,security,infra`)
- `--output <file>`: Write JSON report to a specified file (default `holygrail-report.json`)
- `--verbose`: Show additional debug information

Exit codes:
- `0` — No critical issues and run succeeded
- `1` — One or more issues found or an error occurred during run

Examples:

```bash
# Scan current directory and print JSON
holygrail --json

# Run only security and infra checks
holygrail --categories security,infra

# Scan without Docker checks (faster; useful on CI where Docker isn't available)
holygrail --no-docker
```

## Output Format

The CLI writes a JSON report with the following structure (example keys):

- `summary`: { `score`: number, `maxScore`: number }
- `results`: [
  - `id`: string — unique identifier for the check
  - `category`: string — one of the categories (codeQuality, security, infra, database, performance, observability)
  - `severity`: string — `critical` | `high` | `medium` | `low` | `info`
  - `status`: string — `pass` | `warn` | `fail`
  - `message`: string — human-friendly description
  - `file`?: string — path to an offending file (when applicable)
  - `recommendation`?: string — actionable next steps
]

Example snippet:

```json
{
  "summary": { "score": 36, "maxScore": 100 },
  "results": [
    {
      "id": "secrets-in-repo",
      "category": "security",
      "severity": "critical",
      "status": "fail",
      "message": "Potential secret detected in file .env.example",
      "file": ".env.example",
      "recommendation": "Remove or rotate this secret and add to .gitignore"
    }
  ]
}
```

If you run with `--json`, the report is both printed and written to `holygrail-report.json` by default.

## Checks & Categories

Holygrail runs checks grouped into these categories. Each check returns one structured result.

- `codeQuality` — lint-like heuristics, console.log detection, unused imports heuristics, missing `.gitignore`, presence of Dockerfile, etc.
- `security` — open CORS, secrets in files, missing security middleware, weak JWT usage, unsafe cookie settings.
- `infra` — Dockerfile best-practices, CI presence, docker build attempt, docker-compose sanity.
- `database` — migrations folder checks, destructive SQL patterns, missing connection pooling.
- `performance` — blocking synchronous calls in server code, N+1 query patterns (heuristic), missing caching.
- `observability` — health endpoints, structured logging, error tracking integration, request id middleware.

Each check includes a `recommendation` with next steps. Checks have severity levels to help triage.

## Scoring & Severity

Scoring is a simple severity-cost based system. Each failing/warning check contributes a cost:

- `critical`: 15 points
- `high`: 10 points
- `medium`: 5 points
- `low`: 2 points
- `info`: 0 points

Final score is computed as `max(0, 100 - sum(costs))` and reported in the `summary`.

A lower score indicates more issues; use this metric to gate CI pipelines or track trends over time.

## Plugin API

Holygrail supports a simple plugin interface so external contributors can add checks.

Plugin contract (JavaScript ESM):

```js
// Example plugin file: my-plugin.mjs
export async function runChecks(opts) {
  // opts.path — project root being scanned
  // Return an array of result objects matching the standard schema
  return [
    {
      id: 'my-plugin-check-1',
      category: 'codeQuality',
      severity: 'low',
      status: 'warn',
      message: 'Example plugin finding',
      file: 'src/example.js',
      recommendation: 'Do something'
    }
  ];
}
```

Loading plugins:
- The CLI currently looks for a `plugins` directory in the project root (TBD: plugin discovery may be extended). Place ESM modules there and they will be imported and executed.

Future improvements: support an explicit `--plugin` flag and npm-installable plugins. Contributions welcome.

## Examples & Walkthrough

A quick example using the included example app:

```bash
# From repository root
node ./bin/holygrail.js -p examples --no-docker --json
# Inspect the generated holygrail-report.json
cat holygrail-report.json
```

Interpret key findings, then address the highest severity items first.

## Publishing & Versioning

If you are publishing a scoped package to npm (for example `@autorel/holygrail`), follow these steps:

1. Ensure `package.json` has correct `name` and `version`.
2. Use an npm automation token with publish permissions for the scope/org. Do NOT commit tokens to source control.

Example safe publish steps:

```bash
# Create a temporary .npmrc (do not commit)
cat > .npmrc <<'EOF'
//registry.npmjs.org/:_authToken=${NPM_TOKEN}
EOF

# Publish (public access for scoped packages)
npm publish --access public

# Remove .npmrc immediately
rm -f .npmrc
```

Note: If `npm publish` fails with `You cannot publish over the previously published versions`, bump the `version` in `package.json` and try again.

Deprecating old package name (optional):

```bash
npm deprecate @uditakhouri/holygrail@"*" "Package moved to @autorel/holygrail — please update your dependency"
```

## Contributing

- Follow the code style and existing patterns in `src/`.
- Add unit tests where feasible (future improvement: add test harness and CI tests).
- When adding checks, ensure they return structured results and include a helpful `recommendation`.
- Open PRs against `main` and include a short description and example output.

## Troubleshooting & Common Issues

- ESM import errors with `glob`: use named imports (`import { glob } from 'glob'`) instead of default import.
- Docker checks failing on CI: use `--no-docker` or ensure Docker is available in your runner.
- Publish permission errors (403/404): ensure the token belongs to a user with publish rights to the org or have an org admin publish.
- Interrupted `npm publish`: if a publish was interrupted and the registry shows partial entries, bump the version and retry.

## Where to look in the repo

- `bin/holygrail.js` — CLI entry
- `src/index.js` — orchestrator
- `src/checks/` — check modules organized by category
- `src/utils/` — utilities (fs, AST, docker helper, reporter)
- `examples/` — sample app used for testing

---

If you want, I can also:
- Convert this to `INSTRUCTIONS.md` -> `docs/USAGE.md` and add a sidebar entry for generated docs
- Add a `--help` enhanced output with link to the documentation
- Automatically generate a JSON Schema for `holygrail-report.json`

Tell me which follow-up you'd like and I'll do it next.