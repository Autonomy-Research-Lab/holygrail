# 🏆 Vibecoding Holygrail
> **Production readiness for your JS/TS projects — in seconds.**

[![npm version](https://img.shields.io/npm/v/@autorel/holygrail)](https://www.npmjs.com/package/@autorel/holygrail)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Autonomy Research Lab](https://img.shields.io/badge/Built%20by-Autonomy_Research_Lab-blueviolet)](https://github.com/Autonomy-Research-Lab)

**Holygrail** is the missing link in your CI/CD pipeline. It scans your codebase and produces a comprehensive **Production Readiness Report** covering security, performance, infrastructure, and code quality.

Don't deploy on vibes alone. **Verify your vibes.**

---

## ⚡️ Quick Start

Run it instantly on your current project (no installation required):

```bash
npx @autorel/holygrail
```

Or add it to your project:

```bash
npm install --save-dev @autorel/holygrail
```

And run:

```bash
npx holygrail --json
```

---

## 🚀 Why Holygrail?

Most linters catch syntax errors. **Holygrail catches ecosystem errors.**

- **🛡 Security**: Detects open CORS, secrets, weak JWTs.
- **🏗 Infrastructure**: Validates Dockerfiles, CI presence, docker-compose.
- **⚡️ Performance**: Finds synchronous blockers, N+1 query patterns.
- **📉 Observability**: Checks for health endpoints, structured logging.
- **💾 Database**: Audits migrations and connection pooling.

> *"It's like having a senior engineer review your repository instantly."*

---

## 📊 The Report

Holygrail generates a beautiful CLI summary and a detailed machine-readable JSON report (`holygrail-report.json`) that you can plug into any dashboard.

```json
{
  "summary": { "score": 92, "maxScore": 100 },
  "results": [
    {
      "severity": "critical",
      "status": "fail",
      "message": "Potential secret detected in .env.example"
    }
  ]
}
```

---

## 📚 Documentation

For a deep dive into configuration, plugin APIs, and detailed check logic, see [INSTRUCTIONS.md](./INSTRUCTIONS.md).

---

<p align="center">
  Built with ❤️ by <a href="https://github.com/Autonomy-Research-Lab">Autonomy Research Lab</a>
</p>
