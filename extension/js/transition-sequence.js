// Preview and PNG export use the same sample times and Rive property tracks.
window.RiveTransitionSequence = (() => {
  function plan(entries, fps, mixSeconds, tracks) {
    const poseLoop = entries.length > 1 && !!tracks &&
      entries.every(e => tracks[e.animationIndex] && tracks[e.animationIndex].pose);
    const automatic = mixSeconds === null;
    const mixFrames = Math.round((automatic ? 0.2 : mixSeconds) * fps);
    let frameCount = 0;
    const segments = entries.map((entry, index) => {
      const count = Math.max(1, Math.ceil(entry.duration * fps - 1e-9));
      const segment = {
        ...entry, startFrame: frameCount, frameCount: count,
        mixFrames: entry.animationIndex === undefined ? 0 : poseLoop
          ? (automatic ? count : Math.min(count, mixFrames))
          : index ? Math.min(count - 1, mixFrames) : 0
      };
      frameCount += count;
      return segment;
    });
    return { segments, fps, frameCount, duration: frameCount / fps, poseLoop, automatic };
  }

  // One Rive instance owns all layers, conditions and interpolation for this machine.
  function machineContext(runtime, file, board, index) {
    const instance = new runtime.StateMachineInstance(board.stateMachineByIndex(index), board);
    let view = null;
    const inputs = [], controls = [];
    function dispose() {
      instance.delete();
      if (view) view.unref();
    }
    function add(name, type, control, binding) {
      inputs.push({index: inputs.length, name, type, value: control && type !== "trigger" ? control.value : false,
        ...(binding ? {binding} : {})});
      controls.push(control);
    }
    try {
      for (let i = 0; i < instance.inputCount(); i++) {
        const input = instance.input(i);
        if (input.type === runtime.SMIInput.bool) add(input.name, "boolean", input.asBool());
        else if (input.type === runtime.SMIInput.number) add(input.name, "number", input.asNumber());
        else if (input.type === runtime.SMIInput.trigger) add(input.name, "trigger", input.asTrigger());
        else add(input.name, "unknown", null);
      }
      const model = file.defaultArtboardViewModel(board);
      if (model) {
        view = model.defaultInstance() || model.instance();
        if (view) {
          instance.bindViewModelInstance(view);
          for (const prop of view.getProperties()) {
            if (["boolean", "number", "trigger"].includes(prop.type)) {
              const handle = view[prop.type](prop.name);
              if (handle) add(prop.name, prop.type, handle, prop.name);
            }
          }
        }
      }
    } catch (error) {
      dispose();
      throw error;
    }
    function dispatch(event) {
      if (event.inputIndex == null) return;
      const input = inputs[event.inputIndex], control = controls[event.inputIndex];
      const type = event.inputType || "trigger"; // older recorded sequences only had triggers
      if (!control || input.type !== type || (event.binding || "") !== (input.binding || "")) {
        throw new Error("Rive input has changed / Rive 输入已更改: " + (event.name || event.inputIndex));
      }
      if (type === "trigger") {
        if (input.binding) control.trigger();
        else control.fire();
      } else if ((type === "boolean" && typeof event.value === "boolean") ||
                 (type === "number" && Number.isFinite(event.value))) {
        control.value = event.value;
      } else throw new Error("Invalid Rive input value / Rive 输入值无效: " + input.name);
    }
    return {instance, inputs, dispatch, dispose};
  }

  function player(runtime, file, boardIndex, sequence, machineIndex, tracks) {
    const makeBoard = () => file.artboardByIndex(boardIndex);
    let board = makeBoard();
    let mixed = null;
    let current = null, previous = null, previousBoard = null;
    let context = null;
    const stateChanges = [];
    let eventIndex = 0;
    let frame = 0, index = -1;
    const dt = 1 / sequence.fps;
    const segments = sequence.segments;
    if (machineIndex !== null) {
      try { context = machineContext(runtime, file, board, machineIndex); }
      catch (error) { board.delete(); throw error; }
    }
    function sample(target, animationIndex, time, weight) {
      if (weight <= 0) return;
      const instance = new runtime.LinearAnimationInstance(target.animationByIndex(animationIndex), target);
      if (time !== null) instance.time = time;
      instance.apply(weight);
      instance.delete();
    }
    function mix(from, fromTime, to, toTime, progress) {
      mixed = makeBoard();
      const w = progress * progress * (3 - 2 * progress);
      if (w === 0 || w === 1) {
        sample(mixed, w === 0 ? from : to, w === 0 ? fromTime : toTime, 1);
      } else {
        if (tracks) {
          // Establish shared properties once at the outgoing pose. Only properties
          // missing from the incoming animation release toward the setup pose.
          for (const group of tracks[from].samples) {
            sample(mixed, group.index, fromTime, group.members.has(to) ? 1 : 1 - w);
          }
        } else {
          sample(mixed, from, fromTime, 1 - w);
        }
        sample(mixed, to, toTime, w);
      }
      mixed.advance(0);
    }
    function poseFrame(segment, local) {
      // Each layer's midpoint is its named pose. Interpolate between adjacent
      // midpoints, including across the end of the composition.
      const incomingHalf = local < segment.frameCount / 2;
      const a = incomingHalf ? segments[(index + segments.length - 1) % segments.length] : segment;
      const b = incomingHalf ? segment : segments[(index + 1) % segments.length];
      const position = incomingHalf ? local : local - segment.frameCount;
      const left = a.mixFrames / 2, right = b.mixFrames / 2;
      const span = left + right;
      const progress = span ? Math.max(0, Math.min(1, (position + left) / span)) : (position < 0 ? 0 : 1);
      mix(a.animationIndex, null, b.animationIndex, null, progress);
    }
    function releasePrevious() {
      if (previous) previous.delete();
      if (previousBoard) previousBoard.delete();
      previous = previousBoard = null;
    }
    function step() {
      if (mixed) mixed.delete();
      mixed = null;
      const next = segments[index + 1];
      const entering = next && next.startFrame === frame;
      if (entering) index++;
      const segment = segments[index], local = frame - segment.startFrame;
      if (context) {
        // Arrive at the frame boundary before applying simultaneous inputs there.
        const names = [];
        function advance(seconds) {
          const instance = context.instance;
          instance.advanceAndApply(seconds);
          for (let i = 0; i < instance.stateChangedCount(); i++) {
            const name = instance.stateChangedNameByIndex(i);
            if (name) names.push(name);
          }
        }
        advance(frame ? dt : 0);
        const events = sequence.events;
        let dirty = false;
        if (events) {
          while (eventIndex < events.length && events[eventIndex].frame === frame) {
            context.dispatch(events[eventIndex++]);
            dirty = true;
          }
        } else if (entering && segment.inputIndex != null) {
          context.dispatch(segment);
          dirty = true;
        }
        if (dirty) advance(0);
        if (names.length) stateChanges.push({frame, names});
      } else if (sequence.poseLoop) {
        poseFrame(segment, local);
      } else {
        if (entering) {
          if (current) {
            releasePrevious();
            previous = current;
            previousBoard = board;
            board = makeBoard();
          }
          current = new runtime.LinearAnimationInstance(board.animationByIndex(segment.animationIndex), board);
        }
        const elapsed = entering ? 0 : dt;
        current.advance(elapsed);
        current.apply(1);
        board.advance(elapsed);
        if (previous && local < segment.mixFrames) {
          previous.advance(dt);
          mix(segments[index - 1].animationIndex, previous.time,
            segment.animationIndex, current.time, local / segment.mixFrames);
        } else if (previous) releasePrevious();
      }
      frame++;
      return segment;
    }
    function dispose() {
      if (mixed) mixed.delete();
      releasePrevious();
      if (current) current.delete();
      if (context) context.dispose();
      board.delete();
    }
    return { get board() { return mixed || board; }, stateChanges, step, dispose };
  }
  return { plan, player, machineContext };
})();
