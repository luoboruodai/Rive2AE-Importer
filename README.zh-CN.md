# Rive2AE Importer

[English](README.md) · [下载 v0.2.0](https://github.com/luoboruodai/Rive2AE-Importer/releases/tag/v0.2.0) · [版本说明](docs/releases/v0.2.0.md)

![在 RIVE Master 上打输入关键帧，由 Rive 计算状态切换后更新 AE 合成](docs/media/cover.png)

把 `.riv` 画板带入 After Effects，在镜头时间轴上决定角色何时切换状态。移动触发器、布尔值或数值输入的关键帧，点击 **更新状态机动画**，面板会重算并替换当前合成的序列帧。转场条件、退出时机、插值和并行图层由原文件里的 Rive 状态机处理。

## 安装

| 系统 | 下载 | 完整解压后运行 |
| --- | --- | --- |
| Windows | [Windows 安装包](https://github.com/luoboruodai/Rive2AE-Importer/releases/download/v0.2.0/Rive2AE-Importer-v0.2.0-Windows.zip) | `Install-Windows.cmd` |
| macOS | [macOS 安装包](https://github.com/luoboruodai/Rive2AE-Importer/releases/download/v0.2.0/Rive2AE-Importer-v0.2.0-macOS.zip) | `Install-macOS.command` |

退出 AE，运行对应系统的安装器，再打开 **窗口 → 扩展 → Rive Importer**。安装包内有中英文离线指南。升级时，安装器会先备份旧版扩展。

本版使用未签名的 CEP 扩展包，加载时需要为当前用户的相应 CEP 版本启用未签名扩展。安装器会先询问，这项设置也会影响其他未签名面板。默认针对 AE 2025–2026。AE 2024 请使用指南中的 CSXS 11 安装命令。[安装、卸载与偏好恢复指南](packaging/INSTALL.zh-CN.md) · [SHA-256 校验值](https://github.com/luoboruodai/Rive2AE-Importer/releases/download/v0.2.0/SHA256SUMS.txt)

## 试一次状态切换

![示例开关在 Active 为真时从紫色滑向绿色，为假时滑回](docs/media/signal-switch.gif)

[下载 Signal switch 示例](https://raw.githubusercontent.com/luoboruodai/Rive2AE-Importer/v0.2.0/examples/signal-switch.riv)。上图由这个文件实际渲染而成。它包含 **Rest** 和 **Active** 两个状态，由一个名为 **Active** 的布尔输入控制。

1. 把示例拖入面板，选择 **形态切换 → 原生状态机**，选中 **Switch** 状态机。
2. 添加一次「继续运行」，将 **Active** 设为 true 并添加，再设为 false 添加一次。每个步骤的时长决定下一次输入发生的时间。
3. 点击 **渲染并导入切换**。在新合成里选中 **RIVE Master**，在效果控件或时间轴上移动 **Active** 的关键帧。
4. 点击 **更新状态机动画**。主控标记显示 Rive 实际进入的状态。位置、缩放、旋转、透明度、模糊和曝光可以在 AE 中独立打关键帧。

## 导入模式怎么选

| 目标 | 模式 |
| --- | --- |
| 保留某条时间线的 Rive 外观 | **高保真**。以指定帧率和倍率渲染透明 PNG 序列。 |
| 在 AE 中调整形状路径 | **可编辑形状（实验性）**。将支持的几何和关键帧转为 AE 形状，复杂绘制和几何的结果可能有差异。 |
| 使用文件作者设定的切换关系 | **形态切换 → 原生状态机**。从 Entry 开始，将输入交给选中的状态机。多个独立状态机可分别选择。 |
| 自己安排一组动作的顺序 | **手动时间线混合**。按添加顺序混合时间线。没有状态机的画板默认播放所选的单条时间线。 |

**工程素材。** 导入状态机或切换序列前先保存 AE 工程，面板会把 `Rive Renders` 放在工程旁；未保存的工程使用「文稿」目录。要继续更新，请保留原始 `.riv`、元数据和渲染帧。高保真模式将序列写入临时目录，迁移或归档工程前请使用 AE 的「收集文件」。外部鼠标手势不在本版关键帧录制范围内。

**兼容性。** 扩展清单面向 AE 24.x–26.x。已在 macOS 的 AE 2026 中实测面板、状态机导入、关键帧和渲染结果。CI 分别在 macOS 与 Windows 上检查安装和升级。Windows 上的 AE 图形界面渲染尚未实机验证。[查看安装包检查](https://github.com/luoboruodai/Rive2AE-Importer/actions/workflows/package-check.yml)

## 本地打包

在仓库根目录使用 Python 3.10 或更新版本执行以下命令。macOS 和 Windows 可追加 `--test-installers`，在隔离目录实测解压后的安装器。

```sh
python3 tools/package_release.py --output dist
```

[扩展源码](extension) · [第三方组件许可](THIRD_PARTY_NOTICES.md) · [项目权利说明](LICENSE)
