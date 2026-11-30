# Rive2AE Importer v0.2.0 安装指南

[English](INSTALL.en.md)

macOS 与 Windows 安装包包含相同的 CEP 扩展文件，面向 After Effects 2024–2026。macOS 已在 AE 2026 中实测。Windows 安装器通过 Windows CI 单独验证，Windows 上的 AE 渲染行为仍需宿主实测。

## 安装

1. 完整解压对应系统的 ZIP，保留 `extension`、安装器和指南的相对位置。
2. 保存 AE 工程并退出 AE。
3. macOS 运行 `Install-macOS.command`，Windows 运行 `Install-Windows.cmd`。
4. 此版本通过 Adobe CEP 的未签名扩展加载机制运行。安装器会询问是否为当前用户设置 CSXS 12 的 `PlayerDebugMode`，输入 `y` 启用。该设置也允许相同 CEP 版本的其他未签名扩展运行，修改前会导出已有偏好。AE 2024 使用下方命令指定 CSXS 11。
5. 启动 AE，从 **窗口 > 扩展 > Rive Importer** 打开面板。
6. 在 AE 偏好设置中启用 **脚本和表达式 > 允许脚本写入文件和访问网络**，以便保存渲染帧并更新合成。

Windows 启动器只为本次 PowerShell 进程允许执行随包安装脚本，系统与用户级执行策略保持原值。企业设备仍应遵循自己的脚本执行规定。

如需无交互安装，在解压目录运行对应命令。

```bash
# macOS，AE 2025–2026
bash ./Install-macOS.command --enable-debug --no-prompt
# macOS，AE 2024
bash ./Install-macOS.command --enable-debug --no-prompt --csxs-version 11
```

```powershell
# Windows，AE 2025–2026
.\Install-Windows.cmd -EnableDebug -NoPrompt
# Windows，AE 2024
.\Install-Windows.cmd -EnableDebug -NoPrompt -CsxsVersion 11
```

若 macOS 阻止直接打开下载的命令文件，在终端进入解压目录，运行上方 `bash` 命令。此包未包含 Apple 公证或 Adobe 扩展签名证书。

## 安装目录

| 系统 | 当前用户的扩展目录 |
| --- | --- |
| macOS | `~/Library/Application Support/Adobe/CEP/extensions/com.moonshot.rive-ae-importer` |
| Windows | `%APPDATA%\Adobe\CEP\extensions\com.moonshot.rive-ae-importer` |

## 升级和恢复

保存工程并退出 AE 后运行新版安装器。旧扩展目录先移动到带时间戳的备份，新目录随后启用。扩展和 CEP 偏好备份位于 macOS 的 `~/Library/Application Support/Rive2AE Importer/backups`，或 Windows 的 `%APPDATA%\Rive2AE Importer\backups`。AE 工程及其 `Rive Renders` 素材目录独立保存。

恢复旧版时，退出 AE，将当前扩展目录移到其他位置，再把需要的备份复制回上表所列目录。macOS 的偏好备份可用 `defaults import` 恢复，Windows 的 `.reg` 文件可用注册表编辑器恢复。备份包含对应 CEP 版本的偏好，请确认需要的恢复范围。

## 使用

载入 `.riv` 并选择画板。高保真模式把选定时间线导入为 PNG 序列，可编辑形状模式为实验性功能。「形态切换」遇到状态机时，从原文件的 Entry 开始运行，并使用其声明的输入；画板只有时间线时运行选中的单条时间线。「手动时间线混合」用于明确安排多个时间线。

导入合成包含 `RIVE Master`，可调整变换和已支持的控制。原生状态机合成中，为文件声明的输入打关键帧，然后点击面板的「更新状态机动画」，由原始 Rive 状态机重新计算并替换合成引用。每枚勾选的触发器关键帧触发一次，数值输入采用 AE 的插值。执行更新操作后，渲染结果才会刷新。

保留工程附近生成的 `Rive Renders` 目录，AE 会引用其中的 PNG 和元数据。状态切换以源文件的状态机定义为依据，各独立状态机拥有各自的状态图。本版已测流程未覆盖指针事件录制、音频导出或任意层级的数据绑定控制。

## 卸载

退出 AE 后删除上表所列扩展目录。若仅为本扩展启用了未签名加载，检查其他 CEP 扩展的需要后，可恢复导出的偏好，或删除相应版本的 `PlayerDebugMode`。仍有工程引用时应保留 `Rive Renders` 素材。

## 包内容与校验

`PAYLOAD-SHA256SUMS` 列出每个扩展文件，`PACKAGE-MANIFEST.json` 记录包成员、大小、校验值和源版本。Release 的 `SHA256SUMS.txt` 可校验两个平台的 ZIP。第三方说明见 `THIRD_PARTY_NOTICES.md`。

在线源码和发布说明需联网访问 [GitHub v0.2.0](https://github.com/luoboruodai/Rive2AE-Importer/releases/tag/v0.2.0)。
