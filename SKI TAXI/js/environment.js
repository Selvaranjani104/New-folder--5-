const CLOUDS = [
  { x: 0.11, y: 0.12, scale: 0.72, speed: 8, alpha: 0.28, depth: 0.2 },
  { x: 0.23, y: 0.2, scale: 0.58, speed: 12, alpha: 0.26, depth: 0.2 },
  { x: 0.3, y: 0.1, scale: 0.82, speed: 7, alpha: 0.3, depth: 0.2 },
  { x: 0.2, y: 0.18, scale: 0.66, speed: 10, alpha: 0.28, depth: 0.24 },
  { x: 0.35, y: 0.22, scale: 0.58, speed: 10, alpha: 0.36, depth: 0.43 },
  { x: 0.22, y: 0.36, scale: 1.12, speed: 17, alpha: 0.66, depth: 0.78 },
  { x: 0.4, y: 0.47, scale: 0.9, speed: 13, alpha: 0.58, depth: 0.7 },
  { x: 0.52, y: 0.39, scale: 1.2, speed: 15, alpha: 0.62, depth: 0.82 },
];

const ISLANDS = [
  { x: 0.31, y: 0.52, width: 0.29, trees: 3, seed: 1 },
  { x: 0.51, y: 0.35, width: 0.2, trees: 2, seed: 2 },
  { x: 0.69, y: 0.61, width: 0.32, trees: 4, seed: 3 },
  { x: 0.84, y: 0.39, width: 0.19, trees: 2, seed: 4 },
  { x: 0.43, y: 0.78, width: 0.24, trees: 3, seed: 5 },
];

const PLATFORMS = [
  { x: 0.41, y: 0.45, width: 0.105, phase: 0.7 },
  { x: 0.61, y: 0.49, width: 0.12, phase: 2.2 },
  { x: 0.77, y: 0.51, width: 0.09, phase: 4.1 },
  { x: 0.55, y: 0.7, width: 0.1, phase: 1.4 },
];

function drawCloud(context, x, y, scale, alpha) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.globalAlpha = alpha;
  context.fillStyle = "#fff";
  context.beginPath();
  context.ellipse(0, 10, 58, 18, 0, 0, Math.PI * 2);
  context.ellipse(-31, 0, 31, 23, 0, 0, Math.PI * 2);
  context.ellipse(1, -12, 39, 34, 0, 0, Math.PI * 2);
  context.ellipse(38, 2, 30, 22, 0, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = alpha * 0.35;
  context.fillStyle = "#cce8f1";
  context.beginPath();
  context.ellipse(3, 18, 48, 9, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawMountainRange(context, width, height, color, peaks, offset) {
  context.save();
  context.translate(offset, 0);
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(-width, height);
  const points = [];
  for (let repeat = -1; repeat < 3; repeat += 1) {
    peaks.forEach(([x, y]) => points.push([repeat * width + x * width, y * height]));
  }
  context.lineTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    context.quadraticCurveTo(
      previous[0],
      previous[1],
      (previous[0] + current[0]) / 2,
      (previous[1] + current[1]) / 2,
    );
  }
  context.lineTo(points[points.length - 1][0], points[points.length - 1][1]);
  context.lineTo(width * 3, height);
  context.closePath();
  context.fill();
  context.restore();
}

function drawMountains(context, width, height, cameraX, cameraY) {
  context.save();
  context.translate(width / 2 - cameraX * 0.12, height / 2 - cameraY * 0.12);
  drawMountainRange(context, width, height * 1.5, "rgba(121, 177, 198, .34)", [
    [0, 0.43], [0.08, 0.28], [0.16, 0.42], [0.27, 0.21], [0.37, 0.39],
    [0.49, 0.17], [0.61, 0.38], [0.73, 0.24], [0.86, 0.41], [1, 0.43],
  ], 0);
  drawMountainRange(context, width, height * 1.5, "rgba(101, 157, 181, .28)", [
    [0, 0.46], [0.12, 0.32], [0.21, 0.45], [0.34, 0.25], [0.47, 0.43],
    [0.59, 0.28], [0.71, 0.44], [0.82, 0.3], [0.92, 0.43], [1, 0.46],
  ], -width * 0.16);
  context.restore();
}

function drawTree(context, x, y, size, phase) {
  const sway = Math.sin(phase) * size * 0.035;
  context.save();
  context.translate(x, y);
  context.strokeStyle = "#7a7854";
  context.lineWidth = size * 0.065;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(sway, -size * 0.65);
  context.stroke();
  context.fillStyle = "#79aa83";
  context.beginPath();
  context.arc(sway, -size * 0.67, size * 0.21, 0, Math.PI * 2);
  context.arc(sway - size * 0.13, -size * 0.57, size * 0.16, 0, Math.PI * 2);
  context.arc(sway + size * 0.14, -size * 0.57, size * 0.16, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawIsland(context, island, worldWidth, worldHeight, viewportWidth, viewportHeight, time, cameraX, cameraY) {
  const x = island.x * worldWidth;
  const y = island.y * worldHeight + Math.sin(time * 0.7 + island.seed) * 4;
  const width = island.width * worldWidth * 0.48;
  const height = width * 0.43;

  context.save();
  context.translate(viewportWidth / 2 - cameraX, viewportHeight / 2 - cameraY);
  context.translate(x, y);
  context.scale(width / 200, height / 86);

  context.fillStyle = "rgba(67, 116, 130, .14)";
  context.beginPath();
  context.ellipse(0, 49, 100, 19, 0, 0, Math.PI * 2);
  context.fill();

  const rock = context.createLinearGradient(0, 4, 0, 77);
  rock.addColorStop(0, "#997d67");
  rock.addColorStop(0.55, "#806d63");
  rock.addColorStop(1, "#667581");
  context.fillStyle = rock;
  context.beginPath();
  context.moveTo(-95, -2);
  context.bezierCurveTo(-74, 16, -69, 25, -54, 35);
  context.lineTo(-38, 48);
  context.lineTo(-25, 43);
  context.lineTo(-11, 64);
  context.lineTo(7, 51);
  context.lineTo(24, 70);
  context.lineTo(41, 47);
  context.lineTo(58, 52);
  context.lineTo(72, 32);
  context.bezierCurveTo(84, 23, 90, 12, 96, 0);
  context.closePath();
  context.fill();

  context.fillStyle = "rgba(231, 205, 157, .28)";
  context.beginPath();
  context.moveTo(-72, 20);
  context.lineTo(-39, 47);
  context.lineTo(-28, 42);
  context.lineTo(-44, 25);
  context.closePath();
  context.fill();
  context.beginPath();
  context.moveTo(28, 28);
  context.lineTo(43, 48);
  context.lineTo(58, 51);
  context.lineTo(69, 30);
  context.closePath();
  context.fill();

  const grass = context.createLinearGradient(0, -28, 0, 11);
  grass.addColorStop(0, "#a9c994");
  grass.addColorStop(1, "#76a77e");
  context.fillStyle = grass;
  context.beginPath();
  context.moveTo(-100, 2);
  context.bezierCurveTo(-85, -11, -70, -9, -55, -15);
  context.bezierCurveTo(-38, -24, -23, -15, -6, -20);
  context.bezierCurveTo(14, -26, 29, -13, 46, -17);
  context.bezierCurveTo(65, -22, 82, -11, 100, 1);
  context.bezierCurveTo(75, 12, 50, 9, 27, 13);
  context.bezierCurveTo(0, 17, -29, 13, -54, 12);
  context.bezierCurveTo(-76, 11, -91, 8, -100, 2);
  context.closePath();
  context.fill();

  context.strokeStyle = "rgba(231, 243, 197, .5)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-77, -3);
  context.quadraticCurveTo(-42, -17, -12, -9);
  context.moveTo(18, -10);
  context.quadraticCurveTo(52, -15, 76, -3);
  context.stroke();

  for (let index = 0; index < island.trees; index += 1) {
    const treeX = (index - (island.trees - 1) / 2) * 42;
    const treeY = -8 + Math.abs(treeX) * 0.04;
    drawTree(context, treeX, treeY, index % 2 === 0 ? 24 : 19, time * 1.2 + island.seed + index);
  }

  context.restore();
}

function drawPlatform(context, platform, worldWidth, worldHeight, viewportWidth, viewportHeight, time, cameraX, cameraY) {
  const x = platform.x * worldWidth;
  const y = platform.y * worldHeight + Math.sin(time * 1.1 + platform.phase) * 5;
  const width = platform.width * worldWidth;

  context.save();
  context.translate(viewportWidth / 2 - cameraX, viewportHeight / 2 - cameraY);
  context.translate(x, y);
  context.fillStyle = "rgba(62, 103, 119, .16)";
  context.beginPath();
  context.ellipse(0, 15, width * 0.56, 6, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#9e8569";
  context.beginPath();
  context.moveTo(-width / 2, -3);
  context.lineTo(-width * 0.42, 8);
  context.lineTo(width * 0.42, 8);
  context.lineTo(width / 2, -3);
  context.closePath();
  context.fill();
  context.fillStyle = "#e7c994";
  context.beginPath();
  context.roundRect(-width / 2, -8, width, 10, 4);
  context.fill();
  context.strokeStyle = "rgba(255,255,255,.55)";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(-width * 0.38, -4);
  context.lineTo(width * 0.38, -4);
  context.stroke();
  context.restore();
}

export function createEnvironment(canvas, motionPreference) {
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Sky Taxi needs a Canvas 2D context to draw its environment.");
  }

  let width = 0;
  let height = 0;
  let worldWidth = 0;
  let worldHeight = 0;
  let pixelRatio = 1;
  let time = 0;
  let lastFrameTime = 0;
  let animationId = 0;
  let motionEnabled = !motionPreference.matches;
  let isDragging = false;
  let previousPointer = { x: 0, y: 0 };
  const pressedKeys = new Set();
  const camera = { x: 0, y: 0, targetX: 0, targetY: 0 };

  function clampCamera() {
    camera.targetX = Math.max(width / 2, Math.min(worldWidth - width / 2, camera.targetX));
    camera.targetY = Math.max(height / 2, Math.min(worldHeight - height / 2, camera.targetY));
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const oldWorldWidth = worldWidth;
    const oldWorldHeight = worldHeight;
    width = bounds.width;
    height = bounds.height;
    if (!width || !height) return;

    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    worldWidth = width * 2.4;
    worldHeight = height * 2;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    if (!oldWorldWidth || !oldWorldHeight) {
      camera.x = worldWidth / 2;
      camera.y = worldHeight / 2;
      camera.targetX = camera.x;
      camera.targetY = camera.y;
    } else {
      camera.targetX *= worldWidth / oldWorldWidth;
      camera.targetY *= worldHeight / oldWorldHeight;
      camera.x *= worldWidth / oldWorldWidth;
      camera.y *= worldHeight / oldWorldHeight;
      clampCamera();
    }
    draw();
  }

  function drawBackground() {
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#8bc9e9");
    sky.addColorStop(0.52, "#c8e7f1");
    sky.addColorStop(1, "#fff0d6");
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);

    const sunGlow = context.createRadialGradient(width * 0.76, height * 0.25, 4, width * 0.76, height * 0.25, Math.max(width, height) * 0.46);
    sunGlow.addColorStop(0, "rgba(255, 246, 209, .78)");
    sunGlow.addColorStop(0.2, "rgba(255, 241, 203, .3)");
    sunGlow.addColorStop(1, "rgba(255, 241, 203, 0)");
    context.fillStyle = sunGlow;
    context.fillRect(0, 0, width, height);

    context.save();
    context.globalAlpha = 0.9;
    context.fillStyle = "#fff3c9";
    context.beginPath();
    context.arc(width * 0.76, height * 0.25, Math.min(width, height) * 0.052, 0, Math.PI * 2);
    context.fill();
    context.restore();

    const haze = context.createLinearGradient(0, height * 0.37, 0, height * 0.8);
    haze.addColorStop(0, "rgba(237, 248, 245, 0)");
    haze.addColorStop(0.7, "rgba(240, 249, 242, .38)");
    haze.addColorStop(1, "rgba(255, 244, 220, .22)");
    context.fillStyle = haze;
    context.fillRect(0, height * 0.3, width, height * 0.7);
  }

  function drawCloudLayer(depth, cameraX, cameraY) {
    context.save();
    context.translate(width / 2 - cameraX * depth, height / 2 - cameraY * depth);
    for (const cloud of CLOUDS) {
      if (cloud.depth !== depth) continue;
      const cloudWidth = 120 * cloud.scale;
      const travel = ((cloud.x * worldWidth + time * cloud.speed) % (worldWidth + cloudWidth * 2) + worldWidth + cloudWidth * 2) % (worldWidth + cloudWidth * 2);
      const x = travel - cloudWidth;
      const y = cloud.y * worldHeight + Math.sin(time * 0.16 + cloud.x * 8) * 8;
      drawCloud(context, x, y, cloud.scale, cloud.alpha);
      drawCloud(context, x - worldWidth - cloudWidth, y, cloud.scale, cloud.alpha);
    }
    context.restore();
  }

  function drawIslands(cameraX, cameraY) {
    for (const island of ISLANDS) {
      drawIsland(context, island, worldWidth, worldHeight, width, height, time, cameraX, cameraY);
    }
  }

  function drawPlatforms(cameraX, cameraY) {
    for (const platform of PLATFORMS) {
      drawPlatform(context, platform, worldWidth, worldHeight, width, height, time, cameraX, cameraY);
    }
  }

  function draw() {
    if (!width || !height) return;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, width, height);
    drawBackground();

    const ambientX = motionEnabled ? Math.sin(time * 0.11) * 12 : 0;
    const ambientY = motionEnabled ? Math.cos(time * 0.13) * 6 : 0;
    const cameraX = camera.x + ambientX;
    const cameraY = camera.y + ambientY;

    drawMountains(context, width, height, cameraX, cameraY);
    drawCloudLayer(0.2, cameraX, cameraY);
    drawCloudLayer(0.24, cameraX, cameraY);
    drawIslands(cameraX, cameraY);
    drawPlatforms(cameraX, cameraY);
    drawCloudLayer(0.43, cameraX, cameraY);
    drawCloudLayer(0.7, cameraX, cameraY);
    drawCloudLayer(0.78, cameraX, cameraY);
  }

  function animate(timestamp) {
    const delta = lastFrameTime ? Math.min((timestamp - lastFrameTime) / 1000, 0.05) : 0;
    lastFrameTime = timestamp;
    if (motionEnabled) time += delta;

    const cameraSpeed = 520 * delta;
    if (pressedKeys.has("ArrowLeft")) camera.targetX -= cameraSpeed;
    if (pressedKeys.has("ArrowRight")) camera.targetX += cameraSpeed;
    if (pressedKeys.has("ArrowUp")) camera.targetY -= cameraSpeed;
    if (pressedKeys.has("ArrowDown")) camera.targetY += cameraSpeed;
    clampCamera();

    const easing = 1 - Math.exp(-5 * delta);
    camera.x += (camera.targetX - camera.x) * easing;
    camera.y += (camera.targetY - camera.y) * easing;
    draw();
    animationId = window.requestAnimationFrame(animate);
  }

  function handlePointerDown(event) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    isDragging = true;
    previousPointer = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event) {
    if (!isDragging) return;
    camera.targetX -= event.clientX - previousPointer.x;
    camera.targetY -= event.clientY - previousPointer.y;
    previousPointer = { x: event.clientX, y: event.clientY };
    clampCamera();
  }

  function handlePointerUp() {
    isDragging = false;
  }

  function handleKeyDown(event) {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    pressedKeys.add(event.key);
  }

  function handleKeyUp(event) {
    pressedKeys.delete(event.key);
  }

  function handleWindowBlur() {
    pressedKeys.clear();
  }

  function handleMotionChange(event) {
    motionEnabled = !event.matches;
    if (!motionEnabled) {
      time = 0;
      draw();
    }
  }

  canvas.addEventListener("pointerdown", handlePointerDown);
  canvas.addEventListener("pointermove", handlePointerMove);
  canvas.addEventListener("pointerup", handlePointerUp);
  canvas.addEventListener("pointercancel", handlePointerUp);
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", handleWindowBlur);
  window.addEventListener("resize", resize);
  motionPreference.addEventListener("change", handleMotionChange);
  resize();
  animationId = window.requestAnimationFrame(animate);

  return {
    destroy() {
      window.cancelAnimationFrame(animationId);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointercancel", handlePointerUp);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("resize", resize);
      motionPreference.removeEventListener("change", handleMotionChange);
    },
  };
}
