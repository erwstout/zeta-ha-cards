# Releasing

This works like [ZETA's releases](https://github.com/erwstout/zeta/blob/main/docs/releasing.md): merging a feature or a fix to `main` starts a release, and the owner approves it before anything is published.

- [Which version comes next](#which-version-comes-next)
- [What a release does](#what-a-release-does)
- [Approving a release](#approving-a-release)
- [Trying a release first](#trying-a-release-first)
- [Protecting main](#protecting-main)

## Which version comes next

[semantic-release](https://semantic-release.org) reads the [commit messages](development.md#commit-messages) on `main` and picks the version:

| Commit | Release |
| --- | --- |
| `feat:` | Minor (0.1.0 → 0.2.0) |
| `fix:`, `perf:`, `revert:` | Patch (0.1.0 → 0.1.1) |
| `feat!:` or a `BREAKING CHANGE:` footer | Minor while the cards are 0.x |
| `docs:`, `chore:`, `refactor:`, `test:`, `ci:` and others | None |

To ship 1.0, remove the `releaseRules` line in [`.releaserc.json`](../.releaserc.json) and merge a breaking change.

## What a release does

The [Release workflow](../.github/workflows/release.yml) runs on each push to `main` that calls for a release:

1. Runs CI.
2. Waits for the owner's approval.
3. Builds `zeta-ha-cards.js`.
4. Updates `CHANGELOG.md`, tags `v0.1.0` and creates a GitHub release with the notes and the file. HACS then offers it as an update.

If it fails halfway, use **Re-run failed jobs**.

## Approving a release

GitHub notifies the owner when a run is waiting. Open the run → **Review deployments** → `release`, then:

- **Approve and deploy** to publish it.
- **Reject** to release nothing. The commits stay on `main`, so the next release includes them.

A later merge waits behind an unanswered run. Reject the older run, then approve the newer one, which releases both.

**Setup, once:** in the repository's Settings → Environments, make an environment named `release`. Tick **Required reviewers** and add the owner as the only one. Leave **Prevent self-review** off, or the owner can't approve releases they started. A release fails if the reviewer is missing.

## Trying a release first

A release branch ships several PRs as one release, and lets you try them in Home Assistant before that.

1. Create `release/<version>` from `main` (e.g. `release/0.2.0`). Change the PRs' base to it and squash-merge them there.
2. Each push to the branch runs CI, then publishes a pre-release such as `0.2.0-rc.7`. It needs no approval, and HACS doesn't offer it as a normal update. [How to install it](#installing-a-candidate).
3. Open a PR from the branch to `main` and use **Rebase and merge**, so every change gets its own line in the changelog. Once approved, that publishes the version.

The commits decide the version, not the branch name. If they differ, the candidate's run fails and says which version it should be. To update the branch, rebase it on `main`.

Changes to `.github/workflows` (Dependabot's `ci:` PRs too) go straight to `main`, where they release nothing. Then rebase the release branch. GitHub's docs say a workflow can't publish a pre-release from a branch whose workflows differ from `main`, so the candidate's run stops early if they do.

### Installing a candidate

- **Before 0.1.0 is out:** HACS can't add this repository yet, since it skips pre-releases and finds no built file on `main`. Download `zeta-ha-cards.js` from the pre-release on the [releases page](https://github.com/erwstout/zeta-ha-cards/releases) and install it [by hand](../README.md#by-hand).
- **After that:** HACS → ZETA cards → ⋮ → Redownload, then pick the version. To get candidates as updates, turn on the repository's [pre-release switch](https://hacs.xyz/docs/use/entities/switch/) in Home Assistant. That entity is disabled at first.

Once HACS has the cards, remove the copy you installed by hand and its resource, or both load.

## Protecting main

`main` only takes pull requests with passing checks. The one exception is the release job, which pushes the changelog straight to `main` with a deploy key: a repository owned by a person can't make an exception for the job's own token. Until the rule is on, releases work without the key.

**Setup, once,** in this order:

1. Make an SSH key pair without a passphrase: `ssh-keygen -t ed25519 -N "" -f release-key`. Don't reuse ZETA's: GitHub takes a deploy key in one repository only.
2. In Settings → Deploy keys, add the public key and tick **Allow write access**. Every deploy key with write access gets past the rule, so keep this the only one.
3. In Settings → Environments, make an environment named `release-push` (or open it, if a release already created it). Under **Deployment branches and tags**, allow only the branch `main`. Add no reviewers. Add the private key as an **environment** secret named `RELEASE_DEPLOY_KEY`, not a repository secret: any branch can read those.
4. Delete both key files.
5. Try the key: Actions → **Release key** → **Run workflow**. It also checks the approval setup, and publishes nothing. Go on only when it passes.
6. In Settings → Rules → Rulesets, make a branch rule for the default branch:

   | Setting | Value |
   | --- | --- |
   | Bypass list | **Deploy keys** only (no Repository admin) |
   | Restrict deletions, Block force pushes | On |
   | Require a pull request before merging | On, 0 approvals, squash and rebase only |
   | Require status checks to pass | `Lint, typecheck, test, build` and `Conventional commit messages`, each with **GitHub Actions** as its source |
   | Require branches to be up to date before merging | Off |

7. Watch the next release, the first to use the bypass. If its push to `main` is refused, fix the bypass list and use **Re-run failed jobs** before merging anything else.

If a check is renamed in the workflows, rename it in the rule too, or no PR can merge.

**Replacing the key:** delete it under Deploy keys, then repeat steps 1 to 5. Do this right away if a release dependency is ever compromised, since those run while the key is on disk.
