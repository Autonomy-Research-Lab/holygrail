# NPM Publish Guidelines

1. Bump the version in `package.json` following semver.
2. Build or bundle if necessary (not required for this pure JS ESM project).
3. Run `npm test` and `npm ci` to ensure a clean install.
4. Login to npm: `npm login`.
5. Publish: `npm publish --access public` (for scoped package `@vibecoding/holygrail`).

Notes:
- Ensure `package.json` `name` is available and you have permissions to publish under `@vibecoding` scope.
- Use two-factor auth if required by your npm account.
