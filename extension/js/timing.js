export function normalizeAnimationTiming(durationFrames, framesPerSecond) {
  const fps = Number.isFinite(Number(framesPerSecond)) && Number(framesPerSecond) > 0
    ? Number(framesPerSecond)
    : 60;
  const frames = Number.isFinite(Number(durationFrames)) && Number(durationFrames) > 0
    ? Number(durationFrames)
    : 0;
  return {
    duration: frames / fps,
    durationFrames: frames,
    fps,
  };
}

export function createRenderPlan({ sourceWidth, sourceHeight, scale, fps, duration }) {
  const normalizedFps = Math.max(1, Math.min(120, Math.round(Number(fps) || 60)));
  const normalizedScale = Math.max(1, Math.min(32, Math.round(Number(scale) || 1)));
  const normalizedDuration = Math.max(1 / normalizedFps, Number(duration) || 1);
  return {
    fps: normalizedFps,
    scale: normalizedScale,
    duration: normalizedDuration,
    width: Math.max(1, Math.round(Number(sourceWidth) * normalizedScale)),
    height: Math.max(1, Math.round(Number(sourceHeight) * normalizedScale)),
    frameCount: Math.max(1, Math.ceil(normalizedDuration * normalizedFps)),
  };
}
