# Recover Minimap after an interrupted update

[Deutsch](update-wiederherstellen.md)

Wait for the installer window to close. Open Minimap once and check the version in **About Minimap**. If the version is correct and your workspace opens as expected, you can skip reinstallation. **Update not installed** means the previous version is still running. This notice appears only once. An installation can still be incomplete even if you see no notice.

## Before reinstalling

Save your work and stop any agents that use programs from the installation. Choose **Quit Minimap** from the menu or the Minimap icon in the system tray. Closing the window can leave Minimap running. On Windows, open **Task Manager** (Ctrl+Shift+Esc) and check **Details** for any remaining `Minimap.exe` or `minimap.exe` processes. On Linux, search for Minimap in the system monitor. If a process is still running, close it through the application that started it. If Minimap stops responding, stop all agents first and save any work you still can. Then restart your computer or, on Windows, select Minimap in Task Manager and choose **End task**. You may lose unsaved changes.

**Do not delete your profile or your sandbox folder.** Sandbox projects and their Git worktrees can contain changes you haven't brought back into your main project. Copy both folders, if present, to a private location. Keep the originals in place.

| System  | Profile             | Sandbox projects                   |
| ------- | ------------------- | ---------------------------------- |
| Windows | `%APPDATA%\Minimap` | `%LOCALAPPDATA%\Minimap\Sandboxes` |
| Linux   | `~/.config/Minimap` | `~/.local/share/minimap/sandboxes` |

On Linux, if `XDG_CONFIG_HOME` is set, the profile is in `$XDG_CONFIG_HOME/Minimap`. If `XDG_DATA_HOME` is set, the sandboxes are in `$XDG_DATA_HOME/minimap/sandboxes`. If you use a custom profile path, back up that entire folder, including its `Sandboxes` subfolder.

Download the package for your system from [GitHub Releases](https://github.com/MichaelKayos/Minimap/releases). Choose the same version or a newer one. Follow the release instructions to verify the filename, SHA-256 checksum and build provenance.

## Windows

Run `Minimap-Setup-…-x64.exe` using the same Windows account. Install over the existing installation without uninstalling first. Windows may warn you about the unsigned installer. Stop if you cannot verify its origin. Keep your profile folder even if Minimap would not open at all.

## Linux

Save `Minimap-…-x86_64.AppImage` in a folder you can write to. In the file properties, allow execution as a program. Run the new file directly with the same user account and profile options. If your launcher still points to the old file, update its path after verifying the new installation.

## Check the result

Check the version in **About Minimap**, open a familiar workspace and review your settings. If any data is missing, quit Minimap and check your account and profile path first. Keep the original and the backup separate. Avoid overwriting the profile with an older copy until you know what happened.
