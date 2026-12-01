# Base

## macOS releases and updates

Before creating a release, add these GitHub Actions repository secrets:

- `TAURI_SIGNING_PRIVATE_KEY`: contents of the local Tauri signing key file. Never commit or share the private key.
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the project's Supabase URL and anon/public key, used when building the app.

Push a `v*` tag matching the version in `src-tauri/tauri.conf.json` (the first updater-enabled release is `v0.1.4`). The release workflow publishes macOS DMGs and updater artifacts for Apple Silicon and Intel.

Install the `v0.1.4` DMG manually once: versions installed before the updater was configured cannot update themselves. Later versions are checked at app launch, and the app prompts before downloading and installing an update.
