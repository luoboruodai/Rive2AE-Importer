# Rive2AE Importer v0.2.0 installation

[简体中文](INSTALL.zh-CN.md)

The macOS and Windows ZIPs contain the same CEP extension payload. The extension targets After Effects 2024–2026. macOS AE 2026 has been tested in the application. The Windows package installer is tested separately on Windows CI. An AE session on Windows is still needed to confirm its rendering behavior there.

## Install

1. Extract the entire platform ZIP into a normal folder. Keep `extension`, the installer, and the guides together.
2. Quit After Effects after saving your work.
3. On macOS, run `Install-macOS.command`. On Windows, run `Install-Windows.cmd`.
4. This release uses unsigned Adobe CEP loading. The installer asks whether to set your user's `PlayerDebugMode` for CSXS 12. Answer `y` to enable it. This setting also permits other unsigned CEP extensions for that CEP version. Existing preferences are exported before the setting changes. For AE 2024, select CSXS 11 using the command below.
5. Launch After Effects, then choose **Window > Extensions > Rive Importer**.
6. In AE preferences, enable **Scripting & Expressions > Allow Scripts to Write Files and Access Network** so the extension can save rendered frames and update the composition.

The Windows launcher allows its bundled PowerShell script to run for that process only. It does not persist an execution-policy change. Follow any corporate policy that governs script execution.

For a non-interactive installation, use the appropriate command from the extracted package folder.

```bash
# macOS, AE 2025–2026
bash ./Install-macOS.command --enable-debug --no-prompt
# macOS, AE 2024
bash ./Install-macOS.command --enable-debug --no-prompt --csxs-version 11
```

```powershell
# Windows, AE 2025–2026
.\Install-Windows.cmd -EnableDebug -NoPrompt
# Windows, AE 2024
.\Install-Windows.cmd -EnableDebug -NoPrompt -CsxsVersion 11
```

If macOS blocks the downloaded command, open Terminal in the extracted folder and run the `bash` command above. These packages do not include Apple notarization or an Adobe extension signing certificate.

## Installation locations

| System | Current-user extension directory |
| --- | --- |
| macOS | `~/Library/Application Support/Adobe/CEP/extensions/com.moonshot.rive-ae-importer` |
| Windows | `%APPDATA%\Adobe\CEP\extensions\com.moonshot.rive-ae-importer` |

## Update and restore

Run the new version's installer after saving your AE work and quitting the application. The old extension directory is moved to a timestamped backup before the new directory is activated. Backups and exported CEP preferences are stored under `~/Library/Application Support/Rive2AE Importer/backups` on macOS or `%APPDATA%\Rive2AE Importer\backups` on Windows. Existing AE projects and their `Rive Renders` folders keep their own files.

To restore, quit AE, move the current extension directory elsewhere, and copy the desired backup into the extension directory listed above. Exported macOS preferences can be restored with `defaults import`, and Windows `.reg` files with Registry Editor. Restore only the backup you intend to use because it contains that CEP version's preferences.

## Use the extension

Load a `.riv` file and choose its artboard. High Fidelity imports a selected timeline as a PNG sequence. Editable Shapes is experimental. In Shape Switching, an artboard with a state machine uses the original machine from its Entry state and its declared inputs. An artboard with only timelines runs the selected timeline. Manual Timeline Mix lets you explicitly arrange multiple timelines.

Imported compositions have a `RIVE Master` for transforms and supported controls. In a native state-machine composition, key its declared inputs, then click **Update State Machine** in the panel to re-render the original Rive state machine and relink the composition. Each checked trigger key fires once. Numeric inputs use their AE interpolation. The render is updated when that action is invoked.

Keep the generated `Rive Renders` directory with the AE project. It contains the PNG footage and metadata the project references. Animation transitions depend on the state-machine definitions in the source file. Independent state machines have separate graphs. Pointer event recording, audio export, and arbitrary nested data-binding controls are outside this release's tested workflow.

## Remove

Quit AE and remove the extension directory listed above. If you enabled unsigned loading solely for this installation, restore its exported CEP preference backup or delete that version's `PlayerDebugMode` preference after checking your other CEP extensions. Retain `Rive Renders` while any project still references its footage.

## Package contents and checks

`PAYLOAD-SHA256SUMS` lists every extension file. `PACKAGE-MANIFEST.json` records package membership, sizes, hashes, and the source version. The release's `SHA256SUMS.txt` checks the platform ZIPs. Third-party notices are available in `THIRD_PARTY_NOTICES.md`.

Online source and release notes require an internet connection at [v0.2.0 on GitHub](https://github.com/luoboruodai/Rive2AE-Importer/releases/tag/v0.2.0).
