function pixelAlpha(frame, pixelIndex) {
  return frame[pixelIndex * 4 + 3];
}

function buildCoverage(frames, pixelCount) {
  const coverage = new Uint8ClampedArray(pixelCount);
  for (const frame of frames) {
    for (let pixelIndex = 0; pixelIndex < pixelCount; pixelIndex += 1) {
      coverage[pixelIndex] = Math.max(coverage[pixelIndex], pixelAlpha(frame, pixelIndex));
    }
  }
  return coverage;
}

function findComponents(coverage, width, height, threshold, minimumArea) {
  const pixelCount = width * height;
  const visited = new Uint8Array(pixelCount);
  const queue = new Int32Array(pixelCount);
  const components = [];

  for (let start = 0; start < pixelCount; start += 1) {
    if (visited[start] || coverage[start] < threshold) continue;
    let readIndex = 0;
    let writeIndex = 0;
    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    const pixels = [];
    queue[writeIndex++] = start;
    visited[start] = 1;

    while (readIndex < writeIndex) {
      const pixelIndex = queue[readIndex++];
      const x = pixelIndex % width;
      const y = Math.floor(pixelIndex / width);
      pixels.push(pixelIndex);
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);

      for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
        for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
          if (offsetX === 0 && offsetY === 0) continue;
          const neighborX = x + offsetX;
          const neighborY = y + offsetY;
          if (neighborX < 0 || neighborX >= width || neighborY < 0 || neighborY >= height) continue;
          const neighbor = neighborY * width + neighborX;
          if (!visited[neighbor] && coverage[neighbor] >= threshold) {
            visited[neighbor] = 1;
            queue[writeIndex++] = neighbor;
          }
        }
      }
    }

    if (pixels.length >= minimumArea) {
      components.push({ pixels, minX, minY, maxX, maxY });
    }
  }
  return components;
}

function classifyComponent(component, coverage, width, threshold) {
  const boundsWidth = component.maxX - component.minX + 1;
  const boundsHeight = component.maxY - component.minY + 1;
  const boundsArea = boundsWidth * boundsHeight;
  const occupancy = component.pixels.length / boundsArea;
  if (occupancy >= 0.9) return "rectangle";

  const radiusX = boundsWidth / 2;
  const radiusY = boundsHeight / 2;
  const centerX = component.minX + radiusX;
  const centerY = component.minY + radiusY;
  let mismatches = 0;
  for (let y = component.minY; y <= component.maxY; y += 1) {
    for (let x = component.minX; x <= component.maxX; x += 1) {
      const normalizedX = (x + 0.5 - centerX) / radiusX;
      const normalizedY = (y + 0.5 - centerY) / radiusY;
      const expected = normalizedX * normalizedX + normalizedY * normalizedY <= 1;
      const observed = coverage[y * width + x] >= threshold;
      if (expected !== observed) mismatches += 1;
    }
  }
  return mismatches / boundsArea <= 0.22 ? "ellipse" : "unsupported";
}

function sampleFrameAppearance(frame, component) {
  let maximumAlpha = 0;
  for (const pixelIndex of component.pixels) {
    maximumAlpha = Math.max(maximumAlpha, pixelAlpha(frame, pixelIndex));
  }
  if (maximumAlpha === 0) {
    return { opacity: 0, color: null };
  }

  const colorThreshold = maximumAlpha * 0.72;
  let red = 0;
  let green = 0;
  let blue = 0;
  let samples = 0;
  for (const pixelIndex of component.pixels) {
    const offset = pixelIndex * 4;
    if (frame[offset + 3] >= colorThreshold) {
      red += frame[offset];
      green += frame[offset + 1];
      blue += frame[offset + 2];
      samples += 1;
    }
  }
  return {
    opacity: maximumAlpha / 255,
    color: samples > 0 ? [red / samples / 255, green / samples / 255, blue / samples / 255] : null,
  };
}

function colorsDiffer(first, second, tolerance = 1 / 255) {
  return first.some((value, index) => Math.abs(value - second[index]) > tolerance);
}

export function extractEditableShapes(frames, width, height, fps, options = {}) {
  if (!frames.length) return { shapes: [], unsupportedCount: 0 };
  const pixelCount = width * height;
  const threshold = options.coverageThreshold || 6;
  const minimumArea = options.minimumArea || Math.max(6, Math.round(pixelCount * 0.0001));
  const coverage = buildCoverage(frames, pixelCount);
  const components = findComponents(coverage, width, height, threshold, minimumArea)
    .sort((first, second) => first.minY - second.minY || first.minX - second.minX);
  const shapes = [];
  let unsupportedCount = 0;

  for (const component of components) {
    const type = classifyComponent(component, coverage, width, threshold);
    if (type === "unsupported") {
      unsupportedCount += 1;
      continue;
    }
    const appearances = frames.map((frame) => sampleFrameAppearance(frame, component));
    const firstColor = appearances.find((appearance) => appearance.color)?.color || [1, 1, 1];
    const hasColorAnimation = appearances.some((appearance) => (
      appearance.color && colorsDiffer(firstColor, appearance.color)
    ));
    const prefix = type === "ellipse" ? "Ellipse" : "Rectangle";
    shapes.push({
      name: `${prefix} ${String(shapes.length + 1).padStart(2, "0")}`,
      type,
      center: [
        (component.minX + component.maxX + 1) / 2,
        (component.minY + component.maxY + 1) / 2,
      ],
      size: [
        component.maxX - component.minX + 1,
        component.maxY - component.minY + 1,
      ],
      fillColor: firstColor,
      opacityKeys: appearances.map((appearance, frameIndex) => ({
        time: frameIndex / fps,
        value: Math.max(0, Math.min(100, appearance.opacity * 100)),
      })),
      colorKeys: hasColorAnimation
        ? appearances.map((appearance, frameIndex) => ({
          time: frameIndex / fps,
          value: appearance.color || firstColor,
        }))
        : [],
    });
  }

  return { shapes, unsupportedCount };
}
