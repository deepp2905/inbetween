# Publishing @inbetween-kit/react

## One-time setup

1. Sign in to npm: `npm login`
2. Create the `inbetween-kit` organisation at npmjs.com (Add Organization, free plan). The package is scoped, so the org has to exist before the first publish.
3. Turn on two-factor authentication for publishing. npm will ask for a one-time code on each publish.

## Each release

1. On an up-to-date `main`, bump the version: `npm version <patch|minor> --workspace @inbetween-kit/react`. Use patch (0.1.x) for fixes and minor (0.x.0) for anything that changes the API or what agents are told in `AGENTS.md`.
2. Add the release to `packages/react/CHANGELOG.md`.
3. Check what will ship: `npm pack --dry-run --workspace @inbetween-kit/react`. Expect `dist/`, `AGENTS.md`, `README.md`, `CHANGELOG.md`, `LICENSE` and `package.json`, and nothing else.
4. Publish: `npm publish --workspace @inbetween-kit/react`. The build runs first (`prepack`), and the package is public (`publishConfig.access`).
5. Commit, tag (`git tag react-v<version>`) and push the tag.

## Check it worked

Install it into a fresh React app (`npm i -D @inbetween-kit/react`), then paste the homepage's Copy prompt into a coding agent. That's the path every user takes.

## Undoing a bad release

Within 72 hours, `npm unpublish @inbetween-kit/react@<version>` removes it. After that, publish a fixed patch and run `npm deprecate @inbetween-kit/react@<version> "<reason>"`. A version number can never be reused.
