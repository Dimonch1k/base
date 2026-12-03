# Base

## macOS releases and updates

Before creating a release, add these GitHub Actions repository secrets:

- `TAURI_SIGNING_PRIVATE_KEY`: contents of the local Tauri signing key file. Never commit or share the private key.
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the project's Supabase URL and anon/public key, used when building the app.

To publish a release, open **Actions → Release Tauri app → Run workflow**, select the branch to release, and enter a new stable version such as `0.1.7` (without a `v` prefix). The workflow validates that the version is newer, updates `package.json` and `package-lock.json`, commits the change, creates and pushes the matching `v*` tag, then builds and publishes the macOS DMGs and signed updater artifacts for Apple Silicon and Intel. It also generates release notes from GitHub.

The workflow publishes the release after successful builds. If you push a version tag manually instead, it must match the version in `package.json`; the same workflow will build and publish it. The release workflow needs write access to repository contents, and branch protection must allow its GitHub Actions token to push the version commit and tag.

Install the `v0.1.4` DMG manually once: versions installed before the updater was configured cannot update themselves. Later versions are checked at app launch, and the app prompts before downloading and installing an update.
