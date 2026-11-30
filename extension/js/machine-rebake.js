// Re-evaluate a composition's input keys on its original Rive artboard.
// Render to a new sequence so AE can undo a relink and other compositions keep their footage.
window.RiveMachineRebake = (() => {
  async function run({hostEval, loadRuntime, nodeRequire, drawArtboard, canvasPngBuffer, setProgress}) {
    const requireNode = nodeRequire();
    if (!requireNode) throw new Error("需要 AE 面板 / Open Rive Importer in AE");
    const fs = requireNode("fs"), path = requireNode("path"), BufferClass = requireNode("buffer").Buffer;
    const request = JSON.parse(await hostEval("RiveAE.readMachineEdits()"));
    if (!request.ok) throw new Error(request.error);
    const source = JSON.parse(fs.readFileSync(request.metadataPath, "utf8"));
    if (!path.isAbsolute(source.sourcePath) || !fs.existsSync(source.sourcePath)) {
      throw new Error("找不到原始 .riv 文件 / Original .riv is missing: " + source.sourcePath);
    }
    const runtime = await loadRuntime();
    const file = await runtime.load(new Uint8Array(fs.readFileSync(source.sourcePath)), undefined, false);
    if (!file) throw new Error("无法打开 .riv / Unable to load Rive file");
    let board, context, player, renderer, directory, submitted = false;
    try {
      // Resolve by saved identity. Files from the preceding release only have names.
      let boardIndex = source.artboardIndex;
      if (boardIndex == null) {
        for (let i = 0; i < file.artboardCount(); i++) {
          const b = file.artboardByIndex(i);
          const found = b.name === source.artboard;
          b.delete();
          if (found) { boardIndex = i; break; }
        }
      }
      if (boardIndex == null || boardIndex >= file.artboardCount()) throw new Error("Rive 画板已更改 / Artboard changed");
      board = file.artboardByIndex(boardIndex);
      if (board.name !== source.artboard) throw new Error("Rive 画板已更改 / Artboard changed");
      let machineIndex = source.machineIndex;
      if (machineIndex == null) {
        for (let i = 0; i < board.stateMachineCount(); i++) {
          if (board.stateMachineByIndex(i).name === source.stateMachine) { machineIndex = i; break; }
        }
      }
      if (machineIndex == null || machineIndex >= board.stateMachineCount() ||
          board.stateMachineByIndex(machineIndex).name !== source.stateMachine) {
        throw new Error("Rive 状态机已更改 / State machine changed");
      }
      context = window.RiveTransitionSequence.machineContext(runtime, file, board, machineIndex);
      const inputs = context.inputs;
      if (source.machineInputs && (source.machineInputs.length !== inputs.length || source.machineInputs.some((input, i) =>
          input.name !== inputs[i].name || input.type !== inputs[i].type || input.binding !== inputs[i].binding))) {
        throw new Error("Rive 输入定义已更改，请重新导入 / Rive input definitions changed. Re-import this machine.");
      }
      context.dispose(); context = null;
      board.delete(); board = null;
      const frames = request.frameCount, fps = source.fps;
      const segments = [{name:source.stateMachine, startFrame:0, frameCount:frames, duration:frames/fps}];
      const plan = {segments, events:request.events, fps, frameCount:frames};
      const canvas = document.createElement("canvas");
      canvas.width = source.width; canvas.height = source.height;
      renderer = runtime.makeRenderer(canvas);
      player = window.RiveTransitionSequence.player(runtime, file, boardIndex, plan, machineIndex, null);
      directory = fs.mkdtempSync(path.join(path.dirname(path.dirname(request.metadataPath)), "machine-"));
      const output = path.join(directory, "frames");
      fs.mkdirSync(output);
      for (let f=0; f<frames; f++) {
        player.step();
        drawArtboard(runtime, renderer, canvas, player.board);
        fs.writeFileSync(path.join(output, "frame_"+String(f).padStart(6, "0")+".png"), canvasPngBuffer(canvas, BufferClass));
        setProgress((f+1)/frames);
        if (f % 4 === 3) await new Promise(resolve => setTimeout(resolve, 0));
      }
      const next = {...source, schemaVersion:3, artboardIndex:boardIndex, machineIndex, machineInputs:inputs,
        segments, events:request.events, stateChanges:player.stateChanges,
        duration:frames/fps, frameCount:frames, firstFramePath:path.join(output, "frame_000000.png")};
      const metadataPath = path.join(directory, "sequence.json");
      fs.writeFileSync(metadataPath, JSON.stringify(next), "utf8");
      submitted = true;
      const result = JSON.parse(await hostEval("RiveAE.applyMachineBake("+request.compId+","+
        JSON.stringify(request.metadataPath)+","+JSON.stringify(metadataPath)+")"));
      if (!result.ok) { submitted = false; throw new Error(result.error); }
      return result;
    } finally {
      if (player) player.dispose();
      if (renderer) renderer.delete();
      if (context) context.dispose();
      if (board) board.delete();
      file.unref();
      // An interrupted bridge reply can follow a successful relink.
      if (directory && !submitted) fs.rmSync(directory, {recursive:true, force:true});
    }
  }
  return {run};
})();
