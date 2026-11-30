var RiveAE = RiveAE || {};

RiveAE.readJsonFile = function (path) {
    var file = new File(path);
    if (!file.exists) {
        throw new Error("Metadata file does not exist: " + path);
    }
    file.encoding = "UTF-8";
    file.open("r");
    var contents = file.read();
    file.close();
    return JSON.parse(contents);
};

RiveAE.addControl = function (layer, matchName, displayName, value) {
    var effect = layer.property("ADBE Effect Parade").addProperty(matchName);
    effect.name = displayName;
    if (value !== undefined && value !== null) {
        effect.property(1).setValue(value);
    }
    return effect;
};

RiveAE.stateMachineSummary = function (metadata) {
    var stateMachines = metadata.stateMachines || [];
    var lines = [];
    for (var index = 0; index < stateMachines.length; index++) {
        var machine = stateMachines[index];
        var states = machine.states || [];
        var currentStates = machine.currentStates || [];
        lines.push(machine.name + " [" + (states.length ? states.join(", ") : "-") + "] current: " + (currentStates.length ? currentStates.join(", ") : "-"));
    }
    return lines.join("\n");
};

RiveAE.createEditableShapeLayer = function (comp, metadata, shape) {
    var layer = comp.layers.addShape();
    layer.name = shape.name;
    layer.outPoint = comp.duration;
    layer.comment = "Editable approximation from Rive: " + metadata.sourcePath;
    var transform = layer.property("ADBE Transform Group");
    transform.property("ADBE Anchor Point").setValue([0, 0]);
    transform.property("ADBE Position").setValue([0, 0]);

    var root = layer.property("ADBE Root Vectors Group");
    var group = root.addProperty("ADBE Vector Group");
    group.name = shape.name;
    var contents = group.property("ADBE Vectors Group");
    var geometry;
    if (shape.type === "rectangle") {
        geometry = contents.addProperty("ADBE Vector Shape - Rect");
        geometry.property("ADBE Vector Rect Size").setValue(shape.size);
        geometry.property("ADBE Vector Rect Position").setValue(shape.center);
        geometry.property("ADBE Vector Rect Roundness").setValue(0);
    } else {
        geometry = contents.addProperty("ADBE Vector Shape - Ellipse");
        geometry.property("ADBE Vector Ellipse Size").setValue(shape.size);
        geometry.property("ADBE Vector Ellipse Position").setValue(shape.center);
    }

    var fill = contents.addProperty("ADBE Vector Graphic - Fill");
    var fillColor = fill.property("ADBE Vector Fill Color");
    var fillOpacity = fill.property("ADBE Vector Fill Opacity");
    var baseColor = shape.fillColor.slice(0);
    if (baseColor.length === 3) baseColor.push(1);
    fillColor.setValue(baseColor);

    var opacityKeys = shape.opacityKeys || [];
    for (var opacityIndex = 0; opacityIndex < opacityKeys.length; opacityIndex++) {
        fillOpacity.setValueAtTime(opacityKeys[opacityIndex].time, opacityKeys[opacityIndex].value);
    }
    var colorKeys = shape.colorKeys || [];
    for (var colorIndex = 0; colorIndex < colorKeys.length; colorIndex++) {
        var keyColor = colorKeys[colorIndex].value.slice(0);
        if (keyColor.length === 3) keyColor.push(1);
        fillColor.setValueAtTime(colorKeys[colorIndex].time, keyColor);
    }
    return layer;
};

// A master controls only the footage/shape layers belonging to this import.
// A Layer Control keeps expressions attached across renames and layer reordering.
RiveAE.masterTag = "Rive2AE Master / 1";

RiveAE.selectMaster = function (comp, master) {
    var selected = comp.selectedLayers;
    for (var i = 0; i < selected.length; i++) selected[i].selected = false;
    master.selected = true;
};

RiveAE.masterTiming = function (master, data, zh) {
    var fps = Number(data.fps), count = Number(data.frameCount);
    var pose = data.poseLoop && data.segments && data.segments.length > 1;
    var label = pose ? (zh ? "姿势序号" : "Pose Index") : (zh ? "播放进度 (%)" : "Playback (%)");
    var keys = RiveAE.addControl(master, "ADBE Slider Control", label).property(1);
    var times = [], values = [], centers = [];
    var segments = data.segments || [];
    var markers = master.property("ADBE Marker");
    for (var i = 0; i < segments.length; i++) {
        var seg = segments[i];
        var anchor = seg.startFrame + (pose ? Math.floor(seg.frameCount / 2) : 0);
        centers.push(anchor);
        markers.setValueAtTime(anchor / fps, new MarkerValue((i + 1) + " " + seg.name));
    }
    if (pose) {
        var last = centers.length - 1;
        var seam = (count - centers[last]) / (count - centers[last] + centers[0]);
        if (centers[0] > 0) { times.push(0); values.push(seam); }
        for (var k = 0; k < centers.length; k++) {
            times.push(centers[k] / fps);
            values.push(k + 1);
        }
        times.push(count / fps);
        values.push(centers.length + seam);
    } else {
        times = [0, count / fps];
        values = [0, 100];
    }
    keys.setValuesAtTimes(times, values);
    for (var j = 1; j <= keys.numKeys; j++) {
        keys.setInterpolationTypeAtKey(j, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
    }

    var lines = ["var p = ctrl.effect(" + JSON.stringify(label) + ")(1);", "var total = " + count + ";"];
    if (pose) {
        lines.push("var centers = [" + centers.join(",") + "];",
            "var base = Math.floor(p - 1), n = centers.length;",
            "var i = ((base % n) + n) % n;",
            "var a = centers[i], b = i + 1 < n ? centers[i+1] : total + centers[0];",
            "var frame = Math.floor(a + (p - 1 - base) * (b-a) + 0.0001);",
            "((frame % total + total) % total) / " + fps + ";");
    } else {
        lines.push("var frame = clamp(p / 100 * total, 0, total - 1);");
        if (!data.segments) {
            // Preserve the playback controls familiar from the high-fidelity importer.
            RiveAE.addControl(master, "ADBE Slider Control", "Playback Speed", 100);
            RiveAE.addControl(master, "ADBE Slider Control", "Time Offset", 0);
            RiveAE.addControl(master, "ADBE Checkbox Control", "Loop", 1);
            lines.push("frame = frame * ctrl.effect('Playback Speed')(1) / 100 + ctrl.effect('Time Offset')(1) * " + fps + ";",
                "frame = Math.floor(frame + 0.0001);",
                "frame = ctrl.effect('Loop')(1) ? ((frame % total + total) % total) : frame;");
        }
        lines.push("clamp(Math.floor(frame + 0.0001), 0, total-1) / " + fps + ";");
    }
    return lines.join("\n");
};

RiveAE.masterEffect = function (layer, match, name, changes) {
    var fx = layer.property("ADBE Effect Parade"), suffix = 2, unique = name;
    while (fx.property(unique)) unique = name + " " + suffix++;
    var added = fx.addProperty(match);
    added.name = unique;
    changes.push({layer: layer, name: unique});
    return added;
};

RiveAE.linkMaster = function (layer, master, changes) {
    var link = RiveAE.masterEffect(layer, "ADBE Layer Control", "RIVE Master Link", changes);
    link.property(1).setValue(master.index);
    return "var ctrl = thisLayer.effect(" + JSON.stringify(link.name) + ")(1);\n";
};

RiveAE.bindExpression = function (prop, source) {
    prop.expression = source;
    if (!prop.expressionEnabled || prop.expressionError) throw new Error(prop.name + ": " + prop.expressionError);
};

RiveAE.addMaster = function (comp, data, layers) {
    if (!layers.length) throw new Error("No matching Rive layers / 未找到对应的 Rive 图层");
    var zh = /^zh/i.test(data.locale || app.isoLanguage || "");
    var blur = zh ? "模糊 (px)" : "Blur (px)";
    var exposure = zh ? "曝光 (EV)" : "Exposure (EV)";
    var master, fxLayer, masterSource, fxSource;
    var changes = [], states = [];
    var allOwned = true, timed = Number(data.frameCount) > 1 && Number(data.fps) > 0;
    function owns(layer) {
        for (var i = 0; i < layers.length; i++) if (layers[i].id === layer.id) return true;
        return false;
    }
    for (var i = 1; i <= comp.numLayers; i++) {
        var existing = comp.layer(i);
        if (!owns(existing) && !existing.nullLayer) allOwned = false;
    }
    for (var t = 0; t < layers.length; t++) {
        // Custom remaps and older expression-driven rigs keep their authored timing.
        if (!layers[t].canSetTimeRemapEnabled || layers[t].timeRemapEnabled) timed = false;
    }
    var addFX = function (layer, prefix) {
        var exp = RiveAE.masterEffect(layer, "ADBE Exposure2", "RIVE Exposure", changes);
        RiveAE.bindExpression(exp.property("ADBE Exposure2-0003"), prefix + "ctrl.effect(" + JSON.stringify(exposure) + ")(1);");
        var soft = RiveAE.masterEffect(layer, "ADBE Gaussian Blur 2", "RIVE Blur", changes);
        RiveAE.bindExpression(soft.property(1), prefix + "Math.max(0, ctrl.effect(" + JSON.stringify(blur) + ")(1));");
    };
    try {
        master = comp.layers.addNull(comp.duration);
        masterSource = master.source;
        master.name = "RIVE Master";
        master.label = 13;
        master.startTime = master.inPoint = 0;
        master.outPoint = comp.duration;
        var transform = master.property("ADBE Transform Group");
        transform.property("ADBE Position").setValue([comp.width / 2, comp.height / 2]);
        transform.property("ADBE Opacity").setValue(100);
        master.comment = RiveAE.masterTag + "\n" + (data.sourcePath || "") + "\n" +
            (zh ? "姿势序号对应图层标记。可调整关键帧的时间、数值和缓动。" :
            "Layer markers identify the source samples. Edit the timing, values and easing of the keys.");
        var authored = data.mode === "stateMachine" && data.machineInputs;
        var timing = timed && !authored ? RiveAE.masterTiming(master, data, zh) : null;
        if (authored) {
            master.comment = RiveAE.masterTag + "\n" + data.stateMachine + "\n" +
                (zh ? "为 Rive 输入打关键帧后，在面板点击「更新状态机动画」。已勾选的触发器关键帧各触发一次。" :
                "Key the Rive inputs, then click Update State Machine. Each checked trigger key fires once.");
            RiveAE.addMachineInputs(master, data);
            RiveAE.machineMarkers(master, data);
        }
        RiveAE.addControl(master, "ADBE Slider Control", blur, 0);
        RiveAE.addControl(master, "ADBE Slider Control", exposure, 0);
        if (allOwned) {
            fxLayer = comp.layers.addSolid([1, 1, 1], "RIVE FX", comp.width, comp.height, comp.pixelAspect, comp.duration);
            fxSource = fxLayer.source;
            fxLayer.adjustmentLayer = true;
            fxLayer.startTime = fxLayer.inPoint = 0;
            fxLayer.outPoint = comp.duration;
            fxLayer.label = 9;
            fxLayer.comment = zh ? "可在此调整图层追加作用于整个 Rive 合成的 AE 效果。" : "Add AE effects here to process the full Rive composition.";
            addFX(fxLayer, RiveAE.linkMaster(fxLayer, master, changes));
        }
        master.moveToBeginning();
        for (var n = 0; n < layers.length; n++) {
            var layer = layers[n];
            var st = {layer: layer, locked: layer.locked, parent: layer.parent,
                      start: layer.inPoint, end: layer.outPoint, remap: false, opacity: false};
            states.push(st);
            layer.locked = false;
            if (!layer.parent) layer.parent = master;
            var prefix = RiveAE.linkMaster(layer, master, changes);
            if (!allOwned) addFX(layer, prefix);
            var op = layer.property("ADBE Transform Group").property("ADBE Opacity");
            if (!op.expression) {
                st.opacity = true;
                RiveAE.bindExpression(op, prefix + "value * ctrl.transform.opacity / 100;");
            } else {
                var multi = RiveAE.masterEffect(layer, "ADBE Geometry2", "RIVE Opacity", changes);
                RiveAE.bindExpression(multi.property("ADBE Geometry2-0008"), prefix + "ctrl.transform.opacity;");
            }
            if (timing) {
                layer.timeRemapEnabled = true;
                st.remap = true;
                RiveAE.bindExpression(layer.property("ADBE Time Remapping"), prefix + timing);
                layer.inPoint = st.start;
                layer.outPoint = st.end;
            }
            layer.locked = st.locked;
        }
        RiveAE.selectMaster(comp, master);
        return master;
    } catch (e) {
        for (var s = 0; s < states.length; s++) states[s].layer.locked = false;
        for (var a = changes.length - 1; a >= 0; a--) {
            var fx = changes[a].layer.property("ADBE Effect Parade").property(changes[a].name);
            if (fx) fx.remove();
        }
        for (var k = states.length - 1; k >= 0; k--) {
            var old = states[k];
            if (old.remap) old.layer.timeRemapEnabled = false;
            if (old.opacity) old.layer.property("ADBE Transform Group").property("ADBE Opacity").expression = "";
            if (!old.parent) old.layer.parent = null;
            old.layer.inPoint = old.start;
            old.layer.outPoint = old.end;
            old.layer.locked = old.locked;
        }
        if (fxLayer) fxLayer.remove();
        if (fxSource && !fxSource.usedIn.length) fxSource.remove();
        if (master) master.remove();
        if (masterSource && !masterSource.usedIn.length) masterSource.remove();
        throw e;
    }
};

RiveAE.ensureActiveMaster = function () {
    var undo = false;
    try {
        var comp = app.project && app.project.activeItem;
        if (!(comp instanceof CompItem)) throw new Error("Open a Rive composition / 请先打开 Rive 合成");
        for (var i = 1; i <= comp.numLayers; i++) {
            var l = comp.layer(i);
            if (l.nullLayer && l.comment.split(/[\r\n]/)[0] === RiveAE.masterTag) {
                RiveAE.selectMaster(comp, l);
                return JSON.stringify({ok: true, created: false, controllerName: l.name});
            }
        }
        var pathMatch = /(?:^|[\r\n])Metadata: ([^\r\n]+)/.exec(comp.comment);
        if (!pathMatch || !/^(Rive |Editable Rive )/.test(comp.comment)) throw new Error("Open an imported Rive composition / 请先打开由 Rive2AE 导入的合成");
        var data = RiveAE.readJsonFile(pathMatch[1]);
        var paths = {}, targets = [];
        if (data.firstFramePath) paths[(new File(data.firstFramePath)).fsName] = true;
        var variants = data.variants || [];
        for (var j = 0; j < variants.length; j++) paths[(new File(variants[j].firstFramePath)).fsName] = true;
        for (var k = 1; k <= comp.numLayers; k++) {
            var layer = comp.layer(k);
            if (data.editableShapes && layer.matchName === "ADBE Vector Layer" && layer.comment === "Editable approximation from Rive: " + data.sourcePath) targets.push(layer);
            else if (layer.source instanceof FootageItem && layer.source.file && paths[layer.source.file.fsName]) targets.push(layer);
        }
        app.beginUndoGroup("Add Rive Master");
        undo = true;
        var master = RiveAE.addMaster(comp, data, targets);
        return JSON.stringify({ok: true, created: true, controllerName: master.name});
    } catch (e) {
        return JSON.stringify({ok: false, error: e.toString()});
    } finally {
        if (undo) app.endUndoGroup();
    }
};

RiveAE.importEditableShapes = function (metadataPath) {
    var undoStarted = false, comp;
    try {
        var metadata = RiveAE.readJsonFile(metadataPath);
        var shapes = metadata.editableShapes || [];
        if (shapes.length === 0) {
            throw new Error("No supported editable shapes were found");
        }
        if (!app.project) app.newProject();

        app.beginUndoGroup("Import Editable Rive Shapes");
        undoStarted = true;

        var duration = metadata.frameCount / metadata.fps;
        var compName = metadata.sourceName.replace(/\.riv$/i, "") + " - " + metadata.artboard + " Editable";
        comp = app.project.items.addComp(
            compName,
            metadata.width,
            metadata.height,
            1,
            duration,
            metadata.fps
        );
        comp.comment =
            "Editable Rive approximation\nSource: " + metadata.sourcePath +
            "\nUnsupported shapes: " + (metadata.unsupportedShapeCount || 0) +
            "\nState Machines:\n" + (RiveAE.stateMachineSummary(metadata) || "-") +
            "\nMetadata: " + metadataPath;

        var targets = [];
        for (var shapeIndex = shapes.length - 1; shapeIndex >= 0; shapeIndex--) {
            targets.push(RiveAE.createEditableShapeLayer(comp, metadata, shapes[shapeIndex]));
        }
        var controller = RiveAE.addMaster(comp, metadata, targets);
        comp.openInViewer();

        return JSON.stringify({
            ok: true,
            compId: comp.id,
            compName: comp.name,
            controllerName: controller.name,
            shapeCount: shapes.length,
            unsupportedShapeCount: metadata.unsupportedShapeCount || 0
        });
    } catch (error) {
        if (comp) comp.remove();
        return JSON.stringify({ ok: false, error: error.toString() });
    } finally {
        if (undoStarted) app.endUndoGroup();
    }
};

RiveAE.importSequence = function (metadataPath) {
    var undoStarted = false, comp, footage;
    try {
        var metadata = RiveAE.readJsonFile(metadataPath);
        var firstFrame = new File(metadata.firstFramePath);
        if (!firstFrame.exists) {
            throw new Error("First rendered frame does not exist: " + metadata.firstFramePath);
        }
        if (!app.project) app.newProject();

        app.beginUndoGroup("Import Rive Animation");
        undoStarted = true;

        var importOptions = new ImportOptions(firstFrame);
        importOptions.sequence = metadata.frameCount > 1;
        if (importOptions.sequence) importOptions.forceAlphabetical = true;
        footage = app.project.importFile(importOptions);
        footage.name = metadata.sourceName + " - " + metadata.animation;
        if (metadata.frameCount > 1) footage.mainSource.conformFrameRate = metadata.fps;
        try {
            footage.mainSource.alphaMode = AlphaMode.STRAIGHT;
        } catch (alphaError) {
            // Some AE builds infer straight alpha correctly and expose this as read-only.
        }

        var duration = metadata.frameCount / metadata.fps;
        var compName = metadata.sourceName.replace(/\.riv$/i, "") + " - " + metadata.artboard;
        comp = app.project.items.addComp(
            compName,
            metadata.width,
            metadata.height,
            1,
            duration,
            metadata.fps
        );
        comp.comment = "Rive source: " + metadata.sourcePath +
            "\nState Machines:\n" + (RiveAE.stateMachineSummary(metadata) || "-") +
            "\nMetadata: " + metadataPath;

        var layer = comp.layers.add(footage, duration);
        layer.name = metadata.artboard + " / " + metadata.animation;
        layer.outPoint = duration;
        var controller = RiveAE.addMaster(comp, metadata, [layer]);
        comp.openInViewer();

        return JSON.stringify({
            ok: true,
            compId: comp.id,
            compName: comp.name,
            controllerName: controller.name
        });
    } catch (error) {
        if (comp) comp.remove();
        if (footage && !footage.usedIn.length) footage.remove();
        return JSON.stringify({ ok: false, error: error.toString() });
    } finally {
        if (undoStarted) app.endUndoGroup();
    }
};

// Old panels rendered mutually exclusive stacks. Those PNGs do not contain the mixed frames.
RiveAE.importShapeKeys = function () {
    return JSON.stringify({ok: false, error: "Reopen Rive Importer to render the transition sequence. 请重新打开面板后导入形态切换。"});
};

// Sample native controls in composition time. Triggers use each checked key,
// including adjacent checked keys. Persistent values keep their AE interpolation.
RiveAE.inputLabel = function (input) {
    return "Rive " + (input.index + 1) + " · " + input.name;
};
RiveAE.recordedEvents = function (data) {
    if (data.events) return data.events;
    var events = [], segs = data.segments || [];
    for (var i = 0; i < segs.length; i++) {
        var s = segs[i];
        if (s.inputIndex != null) events.push({frame:s.startFrame, inputIndex:s.inputIndex,
            inputType:s.inputType || "trigger", value:s.value, binding:s.binding});
    }
    return events;
};
RiveAE.addMachineInputs = function (master, data) {
    var inputs = data.machineInputs || [], events = RiveAE.recordedEvents(data);
    for (var i = 0; i < inputs.length; i++) {
        var input = inputs[i], type = input.type;
        if (type !== "number" && type !== "boolean" && type !== "trigger") continue;
        var value = type === "number" ? Number(input.value) : (input.value ? 1 : 0);
        var p = RiveAE.addControl(master, type === "number" ? "ADBE Slider Control" : "ADBE Checkbox Control",
                                  RiveAE.inputLabel(input), value).property(1);
        for (var j = 0; j < events.length; j++) {
            var e = events[j];
            if (e.inputIndex !== input.index) continue;
            if (type !== "trigger" && p.numKeys === 0 && e.frame > 0) p.setValueAtTime(0, value);
            p.setValueAtTime(e.frame / data.fps, type === "trigger" ? 1 : (type === "boolean" ? (e.value ? 1 : 0) : e.value));
        }
        for (var k = 1; k <= p.numKeys; k++) p.setInterpolationTypeAtKey(k, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
    }
};
RiveAE.machineMarkers = function (master, data) {
    var prefix = "Rive · ", markers = master.property("ADBE Marker"), changes = data.stateChanges || [];
    for (var i = markers.numKeys; i >= 1; i--) {
        if (markers.keyValue(i).comment.indexOf(prefix) === 0) markers.removeKey(i);
    }
    for (var j = 0; j < changes.length; j++) {
        var time = changes[j].frame / data.fps;
        if (markers.numKeys && Math.abs(markers.keyTime(markers.nearestKeyIndex(time)) - time) < 0.000001) continue;
        markers.setValueAtTime(time, new MarkerValue(prefix + changes[j].names.join(" / ")));
    }
};
RiveAE.machineSession = function (comp) {
    if (!(comp instanceof CompItem) || !/^Rive stateMachine[\r\n]/.test(comp.comment)) {
        throw new Error("请先打开原生状态机合成 / Open an imported Rive state machine composition");
    }
    var path = comp.comment.match(/(?:^|[\r\n])Metadata: ([^\r\n]+)/);
    if (!path) throw new Error("Missing Rive metadata / 缺少 Rive 元数据");
    var data = RiveAE.readJsonFile(path[1]), master = null, targets = [];
    var source = new File(data.firstFramePath).fsName;
    for (var i = 1; i <= comp.numLayers; i++) {
        var l = comp.layer(i);
        if (l.nullLayer && l.comment.split(/[\r\n]/)[0] === RiveAE.masterTag) master = l;
        if (l.source instanceof FootageItem && l.source.file && l.source.file.fsName === source) targets.push(l);
    }
    if (!targets.length) throw new Error("找不到这次导入的 Rive 素材 / Imported Rive footage is missing");
    return {data:data, path:path[1], comp:comp, master:master, targets:targets};
};
RiveAE.machineEdits = function (session) {
    var data = session.data, comp = session.comp, inputs = data.machineInputs, master = session.master;
    var frames = data.nativeLayer ? Math.max(1, Math.round(comp.duration * data.fps)) : data.frameCount;
    var edits = {compId:comp.id, metadataPath:session.path, frameCount:frames};
    if (!inputs) { edits.events = RiveAE.recordedEvents(data); return edits; }
    if (!master) throw new Error("请先添加 Rive 总控 / Add the Rive Master first");
    var events = [];
    for (var i = 0; i < inputs.length; i++) {
        var input = inputs[i], type = input.type;
        if (type !== "number" && type !== "boolean" && type !== "trigger") continue;
        var fx = master.effect(RiveAE.inputLabel(input));
        if (!fx) throw new Error("缺少主控输入 / Missing control: " + RiveAE.inputLabel(input));
        var p = fx.property(1), last = input.value;
        function add(frame, value) {
            events.push({frame:frame, inputIndex:input.index, inputType:type, value:value, binding:input.binding});
        }
        if (type === "trigger" && !p.expressionEnabled) {
            if (!p.numKeys && p.value) add(0, true);
            for (var k = 1; k <= p.numKeys; k++) {
                var f = Math.ceil(p.keyTime(k) * data.fps - 0.000001);
                if (f >= 0 && f < frames && p.keyValue(k)) add(f, true);
            }
        } else {
            var samples = p.numKeys || p.expressionEnabled ? frames : 1;
            for (var fr = 0; fr < samples; fr++) {
                var raw = p.valueAtTime(fr / data.fps, false), val = type === "number" ? raw : !!raw;
                if (val !== last && (type !== "trigger" || val)) add(fr, val);
                last = val;
            }
        }
    }
    events.sort(function(a,b){return a.frame-b.frame || a.inputIndex-b.inputIndex;});
    edits.events = events;
    return edits;
};
RiveAE.readMachineEdits = function () {
    try {
        var result = RiveAE.machineEdits(RiveAE.machineSession(app.project.activeItem));
        result.ok = true;
        return JSON.stringify(result);
    } catch (e) { return JSON.stringify({ok:false,error:e.toString()}); }
};
RiveAE.applyMachineBake = function (compId, previousPath, metadataPath) {
    var undo = false, footage, replaced = [], oldEnds = [], session, master, oldFXCount, oldMarkers, oldComment;
    try {
        var comp = app.project.itemByID(compId);
        session = RiveAE.machineSession(comp);
        var data = RiveAE.readJsonFile(metadataPath), old = session.data, live = RiveAE.machineEdits(session);
        if (session.path !== previousPath || live.frameCount !== data.frameCount ||
            data.artboard !== old.artboard || data.stateMachine !== old.stateMachine ||
            JSON.stringify(live.events) !== JSON.stringify(data.events)) {
            throw new Error("合成或输入已更改，请再次更新 / Composition or input keys changed during rendering");
        }
        var options = new ImportOptions(new File(data.firstFramePath));
        options.sequence = data.frameCount > 1;
        if (options.sequence) options.forceAlphabetical = true;
        app.beginUndoGroup("Update Rive State Machine"); undo = true;
        footage = app.project.importFile(options);
        if (data.frameCount > 1) {
            footage.mainSource.conformFrameRate = data.fps;
            if (Math.round(footage.duration * data.fps) !== data.frameCount) throw new Error("Incomplete Rive frame sequence");
        }
        try { footage.mainSource.alphaMode = AlphaMode.STRAIGHT; } catch (ignored) {}
        footage.name = session.targets[0].source.name;
        for (var i = 0; i < session.targets.length; i++) {
            var l = session.targets[i], src = l.source, locked = l.locked, end = l.outPoint;
            l.locked = false;
            try {
                l.replaceSource(footage, false);
                replaced.push({layer:l,source:src,locked:locked,end:end});
                l.outPoint = old.nativeLayer && Math.abs(end-old.frameCount/old.fps) < 0.00001 ? comp.duration : end;
            } finally { l.locked = locked; }
        }
        // The legacy import already has a master, or can acquire it in one undo group.
        var m = session.master;
        if (m) {
            master = m;
            oldFXCount = m.property("ADBE Effect Parade").numProperties;
            oldMarkers = [];
            var marker = m.property("ADBE Marker");
            for (var n = 1; n <= marker.numKeys; n++) oldMarkers.push({time:marker.keyTime(n),value:marker.keyValue(n)});
            if (!old.machineInputs) RiveAE.addMachineInputs(m, data);
        }
        if (m && old.nativeLayer && old.frameCount !== data.frameCount) {
            for (var a=1;a<=comp.numLayers;a++) {
                var layer = comp.layer(a);
                if ((layer.id === m.id || (layer.adjustmentLayer && layer.effect("RIVE Master Link") && layer.effect("RIVE Master Link")(1).value === m.index)) &&
                    Math.abs(layer.outPoint-old.frameCount/old.fps)<0.00001) {
                    oldEnds.push({layer:layer,end:layer.outPoint}); layer.outPoint=comp.duration;
                }
            }
        }
        if (m) RiveAE.machineMarkers(m, data);
        else m = RiveAE.addMaster(comp, data, session.targets);
        oldComment = comp.comment;
        comp.comment = comp.comment.replace(/((?:^|[\r\n])Metadata: )[^\r\n]+/, function(all,prefix){return prefix + metadataPath;});
        RiveAE.selectMaster(comp, m);
        // Remove only unreferenced footage created by this updater. Keep the first import for comparison.
        footage.comment = "Rive2AE · state machine update";
        var previous = replaced[0].source;
        if (previous.comment === footage.comment && !previous.usedIn.length) previous.remove();
        return JSON.stringify({ok:true,compName:comp.name,compId:comp.id});
    } catch(e) {
        if (oldComment !== undefined) session.comp.comment = oldComment;
        if (master && oldMarkers) {
            var fx = master.property("ADBE Effect Parade");
            while (fx.numProperties > oldFXCount) fx.property(fx.numProperties).remove();
            var markers = master.property("ADBE Marker");
            while (markers.numKeys) markers.removeKey(markers.numKeys);
            for (var u=0;u<oldMarkers.length;u++) markers.setValueAtTime(oldMarkers[u].time, oldMarkers[u].value);
        }
        for (var k=oldEnds.length-1;k>=0;k--) oldEnds[k].layer.outPoint=oldEnds[k].end;
        for (var j=replaced.length-1;j>=0;j--) {
            var item=replaced[j];item.layer.locked=false;
            item.layer.replaceSource(item.source,false);item.layer.outPoint=item.end;item.layer.locked=item.locked;
        }
        if (footage && !footage.usedIn.length) footage.remove();
        return JSON.stringify({ok:false,error:e.toString()});
    } finally {if(undo)app.endUndoGroup();}
};

RiveAE.importTransitionSequence = function (metadataPath) {
    var comp, footage, undoStarted = false;
    try {
        var data = RiveAE.readJsonFile(metadataPath);
        var segments = data.segments || [];
        var cursor = 0;
        for (var i = 0; i < segments.length; i++) {
            if (segments[i].startFrame !== cursor || !(segments[i].frameCount >= 1)) {
                throw new Error("Invalid transition segment " + (i + 1));
            }
            cursor += segments[i].frameCount;
        }
        if (!segments.length || cursor !== data.frameCount) throw new Error("Invalid sequence length");
        var first = new File(data.firstFramePath);
        if (!first.exists) throw new Error("Rendered sequence missing: " + first.fsName);
        if (!app.project) app.newProject();
        app.beginUndoGroup("Import Rive Transition Sequence");
        undoStarted = true;
        var options = new ImportOptions(first);
        options.sequence = data.frameCount > 1;
        if (options.sequence) options.forceAlphabetical = true;
        footage = app.project.importFile(options);
        if (data.frameCount > 1) {
            footage.mainSource.conformFrameRate = data.fps;
            if (Math.round(footage.duration * data.fps) !== data.frameCount) {
                throw new Error("AE did not read all " + data.frameCount + " Rive frames");
            }
        }
        try { footage.mainSource.alphaMode = AlphaMode.STRAIGHT; } catch (alphaError) {}
        var title = "Rive Timeline Mix";
        if (data.mode === "stateMachine") title = data.stateMachine + " (State Machine)";
        else if (data.mode === "timeline") title = segments[0].name;
        var name = data.sourceName.replace(/\.riv$/i, "") + " - " + title;
        footage.name = name + " [PNG]";
        var duration = cursor / data.fps;
        comp = app.project.items.addComp(name, data.width, data.height, 1, duration, data.fps);
        comp.comment = "Rive " + data.mode + "\nSource: " + data.sourcePath + "\nMetadata: " + metadataPath;
        comp.workAreaStart = 0;
        comp.workAreaDuration = duration;
        var targets = [];
        // All layers reference the same continuous render. Each exposes only its own frame range.
        if (data.nativeLayer) {
            var content = comp.layers.add(footage, duration);
            content.name = data.stateMachine;
            targets.push(content);
        } else for (var index = segments.length - 1; index >= 0; index--) {
            var segment = segments[index];
            var layer = comp.layers.add(footage, duration);
            layer.startTime = 0;
            layer.inPoint = segment.startFrame / data.fps;
            layer.outPoint = (segment.startFrame + segment.frameCount) / data.fps;
            layer.name = (index + 1) + " " + segment.name;
            targets.push(layer);
        }
        var controller = RiveAE.addMaster(comp, data, targets);
        comp.openInViewer();
        return JSON.stringify({ok: true, compId: comp.id, compName: comp.name, frameCount: cursor, controllerName: controller.name});
    } catch (error) {
        if (comp) comp.remove();
        if (footage) footage.remove();
        return JSON.stringify({ok: false, error: error.toString()});
    } finally {
        if (undoStarted) app.endUndoGroup();
    }
};
