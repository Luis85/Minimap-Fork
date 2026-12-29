# Minimap

[Deutsch](README.de.md) · English

Open a project folder to work with files, agents and tickets in one window. The session grid shows which sessions need your attention. Read and edit text in the explorer. The workflow board displays your project’s Markdown tickets and writes changes back to those files.

## Quick start for 0.1.0

### 1. Choose and verify your package

Open [Minimap releases](https://github.com/MichaelKayos/Minimap/releases). For version 0.1.0, save the package for your system and `SHA256SUMS.txt` in the same folder. The packages are unsigned. Check the source and checksum before running the file. Stop if anything differs.

| System | Package | Verify and run |
| --- | --- | --- |
| Windows x64 | `Minimap-Setup-…-x64.exe` | Open PowerShell in your download folder and run `Get-FileHash .\Minimap-Setup-*-x64.exe -Algorithm SHA256`. Compare the hash for your file with its line in `SHA256SUMS.txt`. Run the installer for your user account, then open Minimap from the Start menu. |
| Linux x64 | `Minimap-…-x86_64.AppImage` | In the download folder, run `sha256sum --check --ignore-missing SHA256SUMS.txt`. Look for `OK` next to your file. Make it executable with `chmod +x FILENAME` and run `./FILENAME`. Replace FILENAME with the full filename. |
| macOS | No package for 0.1.0 | This version has no macOS download. |

**Windows may warn you about an unknown publisher.** SmartScreen cannot use a signature to verify the publisher of this installer. Only run it if you trust the source. You can also verify the origin of the package with the [GitHub CLI](https://cli.github.com/). Replace FILENAME with your download’s name and run `gh attestation verify FILENAME --repo MichaelKayos/Minimap`.

### 2. Connect Claude Code

Install [Git](https://git-scm.com/downloads) 2.45 or newer for starting sessions. Install [Claude Code](https://code.claude.com/docs/en/setup) separately. In Minimap, open **Settings → Providers → Accounts**. If you haven’t signed in, choose **Sign in …** for your Claude account. If prompted, select **Subscription** or **Console (API)**. Finish signing in from the embedded terminal.

### 3. Start your first session

1. Choose **File → Open Folder …** and open a project folder you trust.
2. Choose **File → New Session with Options …**. Select **Claude Code** as the provider and **Chat** as the session type.
3. Under **First message**, try “Explain the structure of this project without changing any files.” Choose **Start**.

If the session fails to start, check whether Minimap can find Claude Code under **Settings → Providers → Connections and diagnosis**. You can open an ordinary folder without Git.

## Where your data goes

- Project files and tickets live in the project folder. By default, the board reads `.scratch/<area>/issues/`. Sharing the folder or pushing changes can share those files too.
- Minimap passes your message and the context you include to Claude Code. This can include file contents and images. Claude Code may send that data to your configured provider for processing. Review the context before including sensitive information.
- **Help → Give Feedback…** saves drafts in your local profile. Publishing requires the GitHub CLI (`gh`) with a signed-in account. Use **Preview** to check the text, account and destination. Remove personal details and credentials. Only **Create public issue** publishes your feedback to [MichaelKayos/Minimap](https://github.com/MichaelKayos/Minimap/issues). Anyone can read it. Deleting your local draft leaves the issue on GitHub.

## Pair a phone

1. Connect your computer and phone to the same trusted Wi-Fi network. Open the phone icon in the title bar and choose **Enable Remote Control**.
2. Scan the QR code with your phone. For a local certificate, compare the SHA-256 fingerprint in your browser with the one on your computer. Stop if you can’t verify it or the values differ. Choose **Connect here** if prompted.
3. The phone can read running sessions on the computer and pull requests in open projects. It can send messages to sessions in open projects. You grant permission to start sessions and to approve actions or enter terminal input separately.

**Stop Remote Control** ends access. To unpair a device, choose **Paired devices → Revoke**.

## Updates and limitations

Release packages check GitHub for updates by default. In **Help**, turn off **Automatically check for updates** or choose **Check for Updates…**. Minimap downloads available updates in the background when the installation allows it.

- **Windows** postpones installation while programs from the installation folder are running. Save your work and close those programs before quitting Minimap.
- **Linux** only shows a notice if the AppImage folder is read-only. Download the new file from GitHub and verify it as described above.
- Local development builds have no built-in updates. If installation stops midway, follow the [recovery guide](docs/howto/update-recovery.md).

## Working in a project

- Press Ctrl+Shift+G to open **Git**. When you discard untracked files, Minimap can move them into a recovery folder in the Git directory. Keep the path shown in the result. To recover the files, copy them back without overwriting existing files.
- **Costs** shows token price estimates separately from amounts reported by Claude Code. With a subscription, these figures can differ from your bill. Choose **Configure prices** to supply your own rates.

![Session grid with the explorer](docs/screenshots/session-raster.png)

<details>
<summary>More views from the sample project</summary>

![Start page](docs/screenshots/startseite.png)
![Reading view](docs/screenshots/leseansicht.png)
![New session](docs/screenshots/neue-session.png)
![Feature overview](docs/screenshots/workflow-features.png)
![Board with an open ticket](docs/screenshots/workflow-ticket.png)

</details>

## Run from source

Install Node.js 24 or 26. In the project folder run `npm ci`, then `npm run dev`. Use `npm run check` to check your build. The [testing guide](docs/electron-testing.md) covers local tests and the GitHub Actions workflows.

[Product](PRODUCT.md) · [User flows and keyboard shortcuts](docs/user-flows.md) · [Glossary](GLOSSARY.md) · [Decisions](docs/adr/)

## License

Minimap uses the [MIT license](LICENSE). Dependencies have their own licenses. The Claude Agent SDK is subject to [Anthropic’s terms](https://code.claude.com/docs/en/legal-and-compliance). Minimap is an independent project. Claude and Claude Code are names used by Anthropic.
