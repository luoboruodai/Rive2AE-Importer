const translations = {
  en: {
    "message.updatedMachine": "Updated {name} from its Rive state machine",
    "message.updatingMachine": "Reading AE input keyframes and rendering the Rive state machine…",
    "action.updateMachine": "Update State Machine Animation",
    "sequence.entry": "Entry / default inputs",
    "sequence.manualHint": "Timeline order and mix duration are defined here. For authored transitions, select the state machine.",
    "sequence.animationHint": "Plays the selected source timeline. Choose manual mix to define a sequence across timelines.",
    "sequence.machineHint": "Inputs drive the selected Rive state graph, including conditions, exit time and interpolation. Each state machine runs independently.",
    "sequence.animation": "Authored timeline",
    "runtime.preparing": "Preparing",
    "runtime.loading": "Loading runtime",
    "runtime.ready": "Runtime ready",
    "runtime.parseFailed": "Parse failed",
    "runtime.failed": "Runtime failed",
    "section.source": "Source",
    "section.importSettings": "Import Settings",
    "source.choose": "Choose File...",
    "source.none": "No file selected",
    "drop.title": "Drop a .riv file",
    "drop.subtitle": "or click to choose",
    "drop.clear": "Clear file",
    "preview.label": "Rive Preview",
    "preview.title": "Preview",
    "preview.empty": "Load a Rive file to preview",
    "preview.interactiveTitle": "Move the pointer over the preview to interact with the state machine",
    "preview.noListenersTitle": "This file has no pointer listeners; the preview plays the import animation",
    "field.artboard": "Artboard",
    "field.timeline": "Import Animation",
    "field.fps": "Frame Rate",
    "field.scale": "Render Scale",
    "field.mode": "Import Mode",
    "mode.fidelity": "High Fidelity",
    "mode.editable": "Editable Shapes (Experimental)",
    "mode.shapeKeys": "Shape Keys",
    "section.shapeKeys": "Shape Keys",
    "sequence.timelines": "Manual timeline mix",
    "sequence.machine": "Authored state machine",
    "sequence.mix": "Mix seconds (leave empty for continuous poses)",
    "sequence.stepDuration": "Run after this input / default playback (seconds)",
    "sequence.continue": "Continue playback",
    "sequence.empty": "Add a timeline or state-machine step first",
    "action.addVariant": "Add current animation",
    "action.removeVariant": "Remove",
    "action.shapeKeys": "Render and import transitions",
    "message.variantExists": "{name} is already in the shape-key list",
    "message.renderingVariant": "Rendering {name} {current} / {total}",
    "message.importedShapeKeys": "Imported {name}, {count} shape variants",
    "error.noShapeVariants": "Add at least one animation as a shape variant",
    "summary.dimensions": "Dimensions",
    "summary.duration": "Duration",
    "summary.stateMachines": "State Machines",
    "section.stateMachines": "State Machine Interaction",
    "field.stateMachine": "State Machine",
    "state.inputs": "Inputs",
    "state.states": "Observed states",
    "state.current": "At entry",
    "state.none": "No state machines",
    "state.noInputs": "No inputs",
    "state.noStates": "No state changes reported",
    "state.trigger": "Trigger",
    "state.boolean": "Boolean",
    "state.number": "Number",
    "state.machineSuffix": "State Machine",
    "state.unknown": "Unknown",
    "action.render": "Render and Import",
    "action.editable": "Create Editable Shapes",
    "action.ensureMaster": "Add / Select Rive Master",
    "message.creatingMaster": "Adding or selecting Rive Master...",
    "message.masterCreated": "Added and selected {name}",
    "message.masterSelected": "Selected {name}",
    "message.chooseFile": "Choose a Rive file to begin",
    "message.reading": "Reading Rive file...",
    "message.loadedArtboards": "Loaded {count} artboard(s)",
    "message.noTimeline": "No timeline",
    "message.seconds": "{value} s",
    "message.rendering": "Rendering {current} / {total}",
    "message.extracting": "Extracting editable shapes {current} / {total}",
    "message.importedFrames": "Imported {name}, {count} frames",
    "message.importedShapes": "Imported {name}, {count} editable shape layer(s)",
    "error.readFile": "Unable to read the Rive file",
    "error.unsupportedFile": "Choose a .riv file",
    "error.loadWasm": "Unable to load Rive WASM ({status})",
    "error.notInAe": "This action must run inside After Effects",
    "error.nodeUnavailable": "CEP Node is unavailable",
    "error.selectTimeline": "Select an artboard with a timeline",
    "error.importFailed": "After Effects import failed",
    "error.masterFailed": "Could not add or select Rive Master",
    "error.noEditableShapes": "No supported editable ellipses or rectangles were found",
    "error.editableTooLarge": "Editable extraction is too large. Reduce frame rate or render scale",
  },
  "zh-CN": {
    "message.updatedMachine": "已根据 Rive 状态机更新 {name}",
    "message.updatingMachine": "正在读取 AE 输入关键帧并运行 Rive 状态机…",
    "action.updateMachine": "更新状态机动画",
    "sequence.entry": "Entry／默认输入",
    "sequence.manualHint": "在此指定时间线顺序与混合时长。原文件的切换关系可通过状态机运行。",
    "sequence.animationHint": "播放所选原始时间线。跨时间线编排可选手动混合。",
    "sequence.machineHint": "输入交给所选 Rive 状态图，由内部条件、退出时间和插值决定切换。每个状态机独立运行。",
    "sequence.animation": "原生时间线",
    "runtime.preparing": "准备中",
    "runtime.loading": "加载运行库",
    "runtime.ready": "运行库就绪",
    "runtime.parseFailed": "解析失败",
    "runtime.failed": "运行库失败",
    "section.source": "源文件",
    "section.importSettings": "导入设置",
    "source.choose": "选择文件...",
    "source.none": "未选择文件",
    "drop.title": "拖入 .riv 文件",
    "drop.subtitle": "或点击选择文件",
    "drop.clear": "清除文件",
    "preview.label": "Rive 预览",
    "preview.title": "预览",
    "preview.empty": "载入 Rive 文件后预览",
    "preview.interactiveTitle": "在预览框中移动鼠标与状态机交互",
    "preview.noListenersTitle": "此文件没有鼠标监听器，预览播放导入动画",
    "field.artboard": "画板",
    "field.timeline": "导入动画",
    "field.fps": "帧率",
    "field.scale": "渲染倍率",
    "field.mode": "导入模式",
    "mode.fidelity": "高保真",
    "mode.editable": "可编辑形状（实验性）",
    "mode.shapeKeys": "形态切换",
    "section.shapeKeys": "形态切换",
    "sequence.timelines": "手动时间线混合",
    "sequence.machine": "原生状态机",
    "sequence.mix": "混合秒数（留空让静态姿势连续运动）",
    "sequence.stepDuration": "输入后运行／默认播放（秒）",
    "sequence.continue": "继续运行",
    "sequence.empty": "请先添加动画或状态机步骤",
    "action.addVariant": "添加当前动画",
    "action.removeVariant": "删除",
    "action.shapeKeys": "渲染并导入切换",
    "message.variantExists": "{name} 已在形态列表中",
    "message.renderingVariant": "正在渲染 {name} {current} / {total}",
    "message.importedShapeKeys": "已导入 {name}，共 {count} 个形态变体",
    "error.noShapeVariants": "请先添加至少一个动画形态变体",
    "summary.dimensions": "尺寸",
    "summary.duration": "时长",
    "summary.stateMachines": "状态机",
    "section.stateMachines": "状态机交互",
    "field.stateMachine": "状态机",
    "state.inputs": "输入",
    "state.states": "已观测状态",
    "state.current": "进入时",
    "state.none": "无状态机",
    "state.noInputs": "无输入",
    "state.noStates": "运行库未报告状态变化",
    "state.trigger": "触发",
    "state.boolean": "布尔",
    "state.number": "数值",
    "state.machineSuffix": "状态机",
    "state.unknown": "未知",
    "action.render": "渲染并导入",
    "action.editable": "创建可编辑形状",
    "action.ensureMaster": "添加／选择 Rive 总控",
    "message.creatingMaster": "正在添加或选择 Rive 总控...",
    "message.masterCreated": "已添加并选中 {name}",
    "message.masterSelected": "已选中 {name}",
    "message.chooseFile": "选择一个 Rive 文件开始",
    "message.reading": "正在解析 Rive 文件...",
    "message.loadedArtboards": "已读取 {count} 个画板",
    "message.noTimeline": "无时间线",
    "message.seconds": "{value} 秒",
    "message.rendering": "正在渲染 {current} / {total}",
    "message.extracting": "正在提取可编辑形状 {current} / {total}",
    "message.importedFrames": "已导入 {name}，共 {count} 帧",
    "message.importedShapes": "已导入 {name}，共 {count} 个可编辑形状图层",
    "error.readFile": "无法读取 Rive 文件",
    "error.unsupportedFile": "请选择 .riv 文件",
    "error.loadWasm": "无法加载 Rive WASM（{status}）",
    "error.notInAe": "此操作必须在 After Effects 中运行",
    "error.nodeUnavailable": "CEP Node 环境不可用",
    "error.selectTimeline": "请选择一个包含时间线的画板",
    "error.importFailed": "After Effects 导入失败",
    "error.masterFailed": "无法添加或选择 Rive 总控",
    "error.noEditableShapes": "没有找到受支持的可编辑椭圆或矩形",
    "error.editableTooLarge": "可编辑形状提取数据过大，请降低帧率或渲染倍率",
  },
};

export function normalizeLocale(locale = "") {
  return String(locale).toLowerCase().startsWith("zh") ? "zh-CN" : "en";
}

function readHostLocale(host) {
  if (!host || typeof host.getHostEnvironment !== "function") return "";
  try {
    const raw = host.getHostEnvironment();
    const environment = typeof raw === "string" ? JSON.parse(raw) : raw;
    return environment?.appUILocale || environment?.appLocale || "";
  } catch (error) {
    return "";
  }
}

export function createTranslator(locale) {
  const resolvedLocale = normalizeLocale(locale);
  return (key, parameters = {}) => {
    const template = translations[resolvedLocale][key] || translations.en[key] || key;
    return template.replace(/\{(\w+)\}/g, (match, name) => (
      parameters[name] === undefined ? match : String(parameters[name])
    ));
  };
}

export function initializeI18n({
  host = window.__adobe_cep__,
  root = document,
  navigatorObject = window.navigator,
  localeOverride = "",
} = {}) {
  let locale = normalizeLocale(localeOverride || readHostLocale(host) || navigatorObject.language || "en");
  let translate = createTranslator(locale);

  const apply = () => {
    locale = normalizeLocale(localeOverride || readHostLocale(host) || navigatorObject.language || locale);
    translate = createTranslator(locale);
    root.documentElement.lang = locale;
    for (const element of root.querySelectorAll("[data-i18n]")) {
      element.textContent = translate(element.dataset.i18n);
    }
  };

  apply();
  return {
    get locale() {
      return locale;
    },
    refresh: apply,
    t(key, parameters) {
      return translate(key, parameters);
    },
  };
}
