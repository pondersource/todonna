# Notes on Todonna

What is specific to this app. The rules that all our forks share are in
[AGENTS.md](AGENTS.md).

- **Upstream:** [todonna/todonna.gitlab.io](https://gitlab.com/todonna/todonna.gitlab.io)
- **Other fork:** Ponder Source also has a
  [fork on GitLab](https://gitlab.com/pondersource/todonna.gitlab.io), which
  serves <https://todonna.pondersource.com>; see [README.md](README.md)

## Checks

Use Node.js 22 and `npm ci`.

- `npm test` builds the app and runs the browser tests. `todos.spec.cjs` replaces
  rs.js with [tests/rs-stub](tests/rs-stub/README.md); `sync.spec.cjs` uses the
  real one with a local storage server
- `sha384sum -c scripts/atomic-release.sha384`, after a build, checks that the
  Atomic version is still the published one
