# Rive2AE Importer

[简体中文](README.zh-CN.md) · [Download v0.2.0](https://github.com/luoboruodai/Rive2AE-Importer/releases/tag/v0.2.0) · [Release notes](docs/releases/v0.2.0.md)

![A key on RIVE Master drives an authored Rive state transition, then updates the After Effects composition](docs/media/cover.png)

Bring a `.riv` artboard into After Effects and time its state changes alongside the rest of your shot. Put a key on a Rive trigger, boolean or number, click **Update State Machine Animation**, and the panel renders a new frame sequence into the same composition. Rive evaluates the source file’s conditions, exit times, interpolation and parallel layers.

## Install

| System | Download | Run after extracting the entire ZIP |
| --- | --- | --- |
| Windows | [Windows ZIP](https://github.com/luoboruodai/Rive2AE-Importer/releases/download/v0.2.0/Rive2AE-Importer-v0.2.0-Windows.zip) | `Install-Windows.cmd` |
| macOS | [macOS ZIP](https://github.com/luoboruodai/Rive2AE-Importer/releases/download/v0.2.0/Rive2AE-Importer-v0.2.0-macOS.zip) | `Install-macOS.command` |

Quit AE, run the installer for your system, then reopen AE and choose **Window → Extensions → Rive Importer**. Both ZIPs contain English and Chinese offline instructions. The installer backs up an existing copy before upgrading.

These are unsigned CEP packages. For AE to load the panel, the relevant CEP version must allow unsigned extensions for your user account. The installer asks before changing that setting, which also affects other unsigned panels. The default targets AE 2025–2026. For AE 2024 use the CSXS 11 command in the guide. [Installation, removal and preference restoration](packaging/INSTALL.en.md) · [SHA-256 checksums](https://github.com/luoboruodai/Rive2AE-Importer/releases/download/v0.2.0/SHA256SUMS.txt)

## Try a state change

![The sample switch moves from purple to green when Active is true and returns when it is false](docs/media/signal-switch.gif)

[Download the Signal switch example](https://raw.githubusercontent.com/luoboruodai/Rive2AE-Importer/v0.2.0/examples/signal-switch.riv). The GIF was rendered from this file. Its single boolean input drives two states called **Rest** and **Active**.

1. Drop the file into the panel. Select **Shape Keys → Authored state machine** and the **Switch** machine.
2. Add a wait, set **Active** to true and add it, then add **Active** again with the value false. The duration beside each step determines how long to run before the next input.
3. Click **Render and import transitions**. Select **RIVE Master** in the resulting comp, then move the **Active** key in Effect Controls or the timeline.
4. Click **Update State Machine Animation** to render the new timing. The master’s markers show the states Rive actually entered. Position, scale, rotation, opacity, blur and exposure can be animated separately in AE.

## Choose an import mode

| When you need | Use |
| --- | --- |
| One timeline with the Rive appearance | **High Fidelity** renders a transparent PNG sequence at your chosen scale and frame rate. |
| AE shape paths you can edit | **Editable Shapes (experimental)** converts supported geometry and keyframes. Complex paints and geometry can differ from the Rive render. |
| Transitions authored in the source file | **Shape Keys → Authored state machine** starts at Entry and applies your inputs to the selected machine. Independent machines can be selected separately. |
| A sequence you want to choreograph yourself | **Manual timeline mix** blends selected timelines in your chosen order. Artboards without a machine default to the selected timeline. |

**Project media.** For state-machine and transition imports, save the AE project first. The panel writes `Rive Renders` beside the project, or in Documents for an unsaved project. Keep the original `.riv`, metadata and generated frames accessible for updates. High Fidelity renders into a temporary directory; use AE’s **Collect Files** before moving or archiving the project. External pointer gestures are outside the recorded state-machine input sequence.

**Compatibility.** The manifest targets AE 24.x–26.x. The panel, state-machine import, AE keys and rendered output were exercised in macOS AE 2026. CI installs and upgrades the packages on macOS and Windows runners. Windows AE GUI rendering has not been independently tested. [Package checks](https://github.com/luoboruodai/Rive2AE-Importer/actions/workflows/package-check.yml)

## Build the packages

With Python 3.10 or newer, run the following from the repository root. On macOS or Windows, add `--test-installers` to exercise the extracted installer in an isolated directory.

```sh
python3 tools/package_release.py --output dist
```

The source is under [extension](extension). [Third-party notices](THIRD_PARTY_NOTICES.md) · [Project rights notice](LICENSE)
