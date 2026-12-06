import { LEVELS } from "./levels.js";
import { saveLevelResult } from "./progress.js";
import { playSoundEffect, setTaxiEngineIntensity } from "./audio.js";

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

const KEY_DIRECTIONS = {
  arrowleft: "left",
  a: "left",
  arrowright: "right",
  d: "right",
  arrowup: "up",
  w: "up",
  arrowdown: "down",
  s: "down",
};
const DELIVERY_REWARD = 100;
const PICKUP_REWARD = 25;
const COLLISION_PENALTY = 25;
const CLEAN_MISSION_BONUS = 100;
const LANDING_BONUS_BASE = 10;
const LANDING_ACCURACY_BONUS = 20;
const LANDING_CONTROL_BONUS = 20;
const TIMER_BONUS_PER_SECOND = 0.5;
const MAX_HEALTH = 3;
const INVULNERABILITY_DURATION = 1.35;
const COLLISION_ANIMATION_DURATION = 0.58;

function drawCloud(context, x, y, scale, alpha, color = "#fff", highlight = "#cce8f1") {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.globalAlpha = alpha;
  context.fillStyle = color;
  context.beginPath();
  context.ellipse(0, 10, 58, 18, 0, 0, Math.PI * 2);
  context.ellipse(-31, 0, 31, 23, 0, 0, Math.PI * 2);
  context.ellipse(1, -12, 39, 34, 0, 0, Math.PI * 2);
  context.ellipse(38, 2, 30, 22, 0, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = alpha * 0.35;
  context.fillStyle = highlight;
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

function drawMountains(context, width, height, cameraX, cameraY, skyTheme) {
  context.save();
  context.translate(width / 2 - cameraX * 0.12, height / 2 - cameraY * 0.12);
  drawMountainRange(context, width, height * 1.5, skyTheme.mountainFar || "rgba(121, 177, 198, .34)", [
    [0, 0.43], [0.08, 0.28], [0.16, 0.42], [0.27, 0.21], [0.37, 0.39],
    [0.49, 0.17], [0.61, 0.38], [0.73, 0.24], [0.86, 0.41], [1, 0.43],
  ], 0);
  drawMountainRange(context, width, height * 1.5, skyTheme.mountainNear || "rgba(101, 157, 181, .28)", [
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

function drawCastlePlatform(context, width, time, phase) {
  drawCloud(context, 0, 17, width / 235, 0.76, "#f5d894", "#fff2c9");

  const island = context.createLinearGradient(0, 5, 0, 42);
  island.addColorStop(0, "#f3d48f");
  island.addColorStop(0.52, "#c89b5d");
  island.addColorStop(1, "#8c6881");
  context.fillStyle = island;
  context.beginPath();
  context.moveTo(-width * 0.46, 2);
  context.lineTo(width * 0.46, 2);
  context.lineTo(width * 0.34, 20);
  context.lineTo(width * 0.18, 30);
  context.lineTo(width * 0.08, 26);
  context.lineTo(0, 42);
  context.lineTo(-width * 0.16, 29);
  context.lineTo(-width * 0.31, 32);
  context.closePath();
  context.fill();

  context.fillStyle = "#f4dfa7";
  context.beginPath();
  context.roundRect(-width * 0.46, -3, width * 0.92, 12, 5);
  context.fill();
  context.strokeStyle = "rgba(255, 249, 218, .92)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-width * 0.42, 0);
  context.lineTo(width * 0.42, 0);
  context.stroke();

  const towerWidth = Math.max(15, Math.min(24, width * 0.1));
  const towerHeight = 28 + Math.sin(phase * 2) * 3;
  const towerGradient = context.createLinearGradient(0, -towerHeight, 0, 0);
  towerGradient.addColorStop(0, "#fff0bc");
  towerGradient.addColorStop(1, "#d4a75d");
  for (const side of [-1, 1]) {
    const towerX = side * width * 0.32;
    context.fillStyle = towerGradient;
    context.beginPath();
    context.roundRect(towerX - towerWidth / 2, -towerHeight, towerWidth, towerHeight + 2, 4);
    context.fill();
    context.strokeStyle = "rgba(255, 250, 221, .9)";
    context.lineWidth = 1.4;
    context.stroke();
    context.fillStyle = "#bd8d4e";
    context.beginPath();
    context.moveTo(towerX - towerWidth * 0.64, -towerHeight + 2);
    context.lineTo(towerX, -towerHeight - 14);
    context.lineTo(towerX + towerWidth * 0.64, -towerHeight + 2);
    context.closePath();
    context.fill();
    context.strokeStyle = "#ffe6a3";
    context.lineWidth = 1.2;
    context.beginPath();
    context.moveTo(towerX, -towerHeight - 13);
    context.lineTo(towerX, -towerHeight - 23);
    context.stroke();
    const flagWave = Math.sin(time * 3 + phase + side) * 3;
    context.fillStyle = side < 0 ? "#cb6e64" : "#6e77a7";
    context.beginPath();
    context.moveTo(towerX, -towerHeight - 22);
    context.lineTo(towerX + side * (11 + flagWave), -towerHeight - 19);
    context.lineTo(towerX, -towerHeight - 13);
    context.closePath();
    context.fill();
    context.fillStyle = "#fff1bd";
    context.beginPath();
    context.roundRect(towerX - 2, -towerHeight + 11, 4, 8, 2);
    context.fill();
  }
}

function drawPlatform(context, platform, bounds, viewportWidth, viewportHeight, time, cameraX, cameraY, landed, checkpointActive) {
  const { x, top, width, zoneWidth } = bounds;
  const pulse = 0.72 + Math.sin(time * 3 + platform.phase) * 0.18;
  context.save();
  context.translate(viewportWidth / 2 - cameraX, viewportHeight / 2 - cameraY);
  context.translate(x, top);
  context.fillStyle = "rgba(62, 103, 119, .16)";
  context.beginPath();
  context.ellipse(0, 28, width * 0.58, 7, 0, 0, Math.PI * 2);
  context.fill();

  if (platform.material === "cloud") {
    drawCloud(context, 0, 12, width / 235, 0.88);
    context.fillStyle = "#8abac7";
    context.beginPath();
    context.roundRect(-width * 0.43, 2, width * 0.86, 20, 10);
    context.fill();
    context.fillStyle = "#f4ffff";
    context.beginPath();
    context.roundRect(-width * 0.45, -2, width * 0.9, 12, 6);
    context.fill();
    context.strokeStyle = "rgba(155, 204, 207, .8)";
    context.lineWidth = 1.4;
    context.beginPath();
    context.moveTo(-width * 0.37, 3);
    context.quadraticCurveTo(0, -1, width * 0.37, 3);
    context.stroke();
  } else if (platform.material === "castle") {
    drawCastlePlatform(context, width, time, platform.phase);
  } else {
    const stone = context.createLinearGradient(0, 5, 0, 32);
    stone.addColorStop(0, "#a68a6e");
    stone.addColorStop(1, "#6f7d7a");
    context.fillStyle = stone;
    context.beginPath();
    context.moveTo(-width * 0.43, 4);
    context.lineTo(-width * 0.33, 18);
    context.lineTo(-width * 0.19, 28);
    context.lineTo(-width * 0.08, 23);
    context.lineTo(0, 34);
    context.lineTo(width * 0.13, 23);
    context.lineTo(width * 0.28, 29);
    context.lineTo(width * 0.4, 17);
    context.lineTo(width * 0.44, 4);
    context.closePath();
    context.fill();
    context.fillStyle = "#8ab88d";
    context.beginPath();
    context.ellipse(0, 3, width * 0.47, 8, 0, Math.PI, Math.PI * 2);
    context.lineTo(width * 0.45, 6);
    context.quadraticCurveTo(0, 15, -width * 0.45, 6);
    context.closePath();
    context.fill();
    context.strokeStyle = "rgba(224, 240, 191, .65)";
    context.lineWidth = 1.5;
    context.beginPath();
    context.ellipse(0, 3, width * 0.4, 5, 0, Math.PI, Math.PI * 2);
    context.stroke();
  }

  const isCastle = platform.material === "castle";
  const zone = context.createLinearGradient(0, -4, 0, 8);
  zone.addColorStop(0, isCastle
    ? `rgba(255, 245, 196, ${0.78 + pulse * 0.18})`
    : `rgba(222, 255, 227, ${0.72 + pulse * 0.2})`);
  zone.addColorStop(1, isCastle
    ? `rgba(222, 165, 69, ${0.3 + pulse * 0.18})`
    : `rgba(99, 194, 154, ${0.22 + pulse * 0.15})`);
  context.beginPath();
  context.fillStyle = zone;
  context.roundRect(-zoneWidth / 2, -3, zoneWidth, 9, 5);
  context.fill();
  context.strokeStyle = isCastle
    ? `rgba(255, 251, 224, ${0.82 + pulse * 0.16})`
    : `rgba(247, 255, 233, ${0.78 + pulse * 0.2})`;
  context.lineWidth = 1.5;
  context.setLineDash([5, 4]);
  context.beginPath();
  context.roundRect(-zoneWidth / 2 + 3, -2, zoneWidth - 6, 7, 4);
  context.stroke();
  context.setLineDash([]);
  context.fillStyle = isCastle ? "#fff6d8" : "#f7ffe2";
  context.beginPath();
  context.ellipse(0, 1, 4, 2.5, 0, 0, Math.PI * 2);
  context.fill();

  if (!landed) {
    const beaconGlow = context.createRadialGradient(0, -37, 1, 0, -37, 17 + pulse * 5);
    beaconGlow.addColorStop(0, `rgba(245, 255, 194, ${0.82 * pulse})`);
    beaconGlow.addColorStop(1, "rgba(133, 217, 155, 0)");
    context.fillStyle = beaconGlow;
    context.beginPath();
    context.arc(0, -37, 22, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = `rgba(244, 255, 218, ${0.55 + pulse * 0.3})`;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, -27);
    context.lineTo(0, -17);
    context.stroke();
    context.fillStyle = "#f7ffd0";
    context.beginPath();
    context.arc(0, -31, 4 + pulse, 0, Math.PI * 2);
    context.fill();
  }
  if (platform.checkpoint) {
    const markerX = width * 0.34;
    const markerY = -30;
    const markerColor = checkpointActive
      ? isCastle ? "#c7953f" : "#4caa91"
      : isCastle ? "#dfb85e" : "#71aebe";
    context.strokeStyle = `rgba(235, 255, 249, ${0.62 + pulse * 0.3})`;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(markerX, markerY + 9);
    context.lineTo(markerX, markerY + 20);
    context.stroke();
    context.save();
    context.translate(markerX, markerY);
    context.rotate(Math.PI / 4);
    context.fillStyle = markerColor;
    context.fillRect(-6, -6, 12, 12);
    context.strokeStyle = "#f4ffff";
    context.lineWidth = 1.2;
    context.strokeRect(-6, -6, 12, 12);
    context.restore();
    context.fillStyle = markerColor;
    context.font = '700 7px "Manrope", "Segoe UI", sans-serif';
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("CP", markerX, markerY - 12);
  }
  if (platform.fuelStation) {
    const stationX = isCastle
      ? (platform.checkpoint ? -1 : 1) * width * 0.34
      : -width * 0.34;
    context.fillStyle = "rgba(241, 252, 240, .96)";
    context.beginPath();
    context.roundRect(stationX - 18, -41, 36, 13, 6);
    context.fill();
    context.strokeStyle = "rgba(99, 164, 121, .8)";
    context.lineWidth = 1;
    context.stroke();
    context.fillStyle = "#4d8968";
    context.font = '700 6px "Manrope", "Segoe UI", sans-serif';
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("FUEL", stationX, -34.5);
  }
  context.restore();
}

function getPlatformBounds(platform, worldWidth, worldHeight, time) {
  const width = platform.width * worldWidth;
  let x = platform.x * worldWidth;
  let top = platform.y * worldHeight + Math.sin(time * 1.1 + platform.phase) * 3;
  if (platform.motion) {
    const offset = Math.sin(time * platform.motion.speed + platform.motion.phase) * platform.motion.amplitude;
    if (platform.motion.axis === "x") {
      x += offset * worldWidth;
    } else {
      top += offset * worldHeight;
    }
  }
  return {
    x,
    top,
    width,
    height: 24,
    zoneWidth: width * platform.zoneRatio,
  };
}

const TAXI_COLLISION_HULL = [
  [-0.46, -0.24],
  [0.46, -0.24],
  [0.46, 0.20],
  [-0.46, 0.20],
];

function getTaxiCollisionPolygon(x, y, size, rotation) {
  const cosine = Math.cos(rotation);
  const sine = Math.sin(rotation);
  return TAXI_COLLISION_HULL.map(([localX, localY]) => ({
    x: x + size * (localX * cosine - localY * sine),
    y: y + size * (localX * sine + localY * cosine),
  }));
}

function getPolygonBounds(polygon) {
  return polygon.reduce((bounds, point) => ({
    left: Math.min(bounds.left, point.x),
    right: Math.max(bounds.right, point.x),
    top: Math.min(bounds.top, point.y),
    bottom: Math.max(bounds.bottom, point.y),
  }), {
    left: Infinity,
    right: -Infinity,
    top: Infinity,
    bottom: -Infinity,
  });
}

function getPolygonCenter(polygon) {
  const total = polygon.reduce((center, point) => ({
    x: center.x + point.x,
    y: center.y + point.y,
  }), { x: 0, y: 0 });
  return { x: total.x / polygon.length, y: total.y / polygon.length };
}

function getPolygonAxes(polygon) {
  return polygon.map((point, index) => {
    const next = polygon[(index + 1) % polygon.length];
    const edgeX = next.x - point.x;
    const edgeY = next.y - point.y;
    const length = Math.hypot(edgeX, edgeY);
    return { x: -edgeY / length, y: edgeX / length };
  });
}

function projectPolygon(polygon, axis) {
  let minimum = Infinity;
  let maximum = -Infinity;
  for (const point of polygon) {
    const projection = point.x * axis.x + point.y * axis.y;
    minimum = Math.min(minimum, projection);
    maximum = Math.max(maximum, projection);
  }
  return { minimum, maximum };
}

function getPolygonContact(first, second) {
  const firstCenter = getPolygonCenter(first);
  const secondCenter = getPolygonCenter(second);
  let minimumOverlap = Infinity;
  let contactAxis = null;

  for (const axis of [...getPolygonAxes(first), ...getPolygonAxes(second)]) {
    const firstProjection = projectPolygon(first, axis);
    const secondProjection = projectPolygon(second, axis);
    const overlap = Math.min(
      firstProjection.maximum - secondProjection.minimum,
      secondProjection.maximum - firstProjection.minimum,
    );
    if (overlap < 0) return null;
    if (overlap < minimumOverlap) {
      minimumOverlap = overlap;
      contactAxis = axis;
    }
  }

  if ((firstCenter.x - secondCenter.x) * contactAxis.x
    + (firstCenter.y - secondCenter.y) * contactAxis.y < 0) {
    contactAxis = { x: -contactAxis.x, y: -contactAxis.y };
  }
  return { normalX: contactAxis.x, normalY: contactAxis.y, penetration: minimumOverlap };
}

function getCirclePolygonContact(polygon, centerX, centerY, radius) {
  const nearest = polygon.reduce((closest, point) => (
    Math.hypot(point.x - centerX, point.y - centerY)
      < Math.hypot(closest.x - centerX, closest.y - centerY)
      ? point
      : closest
  ), polygon[0]);
  const vertexAxisLength = Math.hypot(nearest.x - centerX, nearest.y - centerY);
  const axes = getPolygonAxes(polygon);
  if (vertexAxisLength > 0) {
    axes.push({
      x: (nearest.x - centerX) / vertexAxisLength,
      y: (nearest.y - centerY) / vertexAxisLength,
    });
  }

  const polygonCenter = getPolygonCenter(polygon);
  let minimumOverlap = Infinity;
  let contactAxis = null;
  for (const axis of axes) {
    const polygonProjection = projectPolygon(polygon, axis);
    const circleCenter = centerX * axis.x + centerY * axis.y;
    const circleMinimum = circleCenter - radius;
    const circleMaximum = circleCenter + radius;
    const overlap = Math.min(
      polygonProjection.maximum - circleMinimum,
      circleMaximum - polygonProjection.minimum,
    );
    if (overlap < 0) return null;
    if (overlap < minimumOverlap) {
      minimumOverlap = overlap;
      contactAxis = axis;
    }
  }

  if ((polygonCenter.x - centerX) * contactAxis.x
    + (polygonCenter.y - centerY) * contactAxis.y < 0) {
    contactAxis = { x: -contactAxis.x, y: -contactAxis.y };
  }
  return { normalX: contactAxis.x, normalY: contactAxis.y, penetration: minimumOverlap };
}

function drawExhaust(context, particles, cameraX, cameraY, width, height) {
  context.save();
  context.translate(width / 2 - cameraX, height / 2 - cameraY);
  for (const particle of particles) {
    const progress = particle.life / particle.maxLife;
    const radius = particle.size * (0.7 + (1 - progress) * 1.4);
    const glow = context.createRadialGradient(particle.x, particle.y, 0, particle.x, particle.y, radius);
    glow.addColorStop(0, `rgba(255, 246, 207, ${progress * 0.9})`);
    glow.addColorStop(0.35, `rgba(255, 190, 96, ${progress * 0.65})`);
    glow.addColorStop(1, "rgba(255, 155, 91, 0)");
    context.fillStyle = glow;
    context.beginPath();
    context.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawTaxi(context, taxi, time, cameraX, cameraY, width, height, invulnerabilityTime, motionEnabled) {
  const flightMotion = Math.max(taxi.throttle, Math.min(1, Math.hypot(taxi.velocityX, taxi.velocityY) / 340));
  const bob = taxi.phase === "landed"
    ? 0
    : Math.sin(time * (4.2 + flightMotion * 1.2)) * (1.8 + flightMotion * 1.4);
  const scale = taxi.size / 120;
  const screenX = width / 2 + taxi.x - cameraX;
  const screenY = height / 2 + taxi.y - cameraY + bob + taxi.visualOffsetY;
  const enginePulse = 0.58 + Math.sin(time * 17) * 0.16 + taxi.throttle * 0.24;

  context.save();
  if (motionEnabled && invulnerabilityTime > 0 && Math.floor(invulnerabilityTime * 14) % 2 === 0) {
    context.globalAlpha = 0.35;
  }
  context.translate(screenX, screenY);
  context.fillStyle = "rgba(54, 100, 120, .2)";
  context.beginPath();
  context.ellipse(0, 27 * scale, 48 * scale, 8 * scale, 0, 0, Math.PI * 2);
  context.fill();
  context.rotate(taxi.rotation);
  context.scale(scale, scale);

  const engineGlow = context.createRadialGradient(-52, 4, 1, -52, 4, 21 + enginePulse * 8);
  engineGlow.addColorStop(0, `rgba(255, 239, 177, ${0.42 + enginePulse * 0.2})`);
  engineGlow.addColorStop(1, "rgba(255, 177, 82, 0)");
  context.fillStyle = engineGlow;
  context.beginPath();
  context.arc(-52, 4, 25 + enginePulse * 8, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = `rgba(255, 178, 78, ${0.72 + enginePulse * 0.2})`;
  context.beginPath();
  context.moveTo(-50, -3);
  context.lineTo(-50 - (10 + enginePulse * 8), 3);
  context.lineTo(-50, 9);
  context.closePath();
  context.fill();

  context.fillStyle = "#e5ad5c";
  context.beginPath();
  context.moveTo(-24, 10);
  context.lineTo(-54, 23);
  context.lineTo(-11, 18);
  context.lineTo(1, 8);
  context.closePath();
  context.fill();
  context.fillStyle = "#f8d78e";
  context.beginPath();
  context.moveTo(20, 9);
  context.lineTo(52, 20);
  context.lineTo(25, 17);
  context.lineTo(12, 7);
  context.closePath();
  context.fill();

  const body = context.createLinearGradient(0, -21, 0, 20);
  body.addColorStop(0, "#ffe595");
  body.addColorStop(0.62, "#ffd05e");
  body.addColorStop(1, "#efa744");
  context.fillStyle = body;
  context.strokeStyle = "#bd7b39";
  context.lineWidth = 2.5;
  context.beginPath();
  context.moveTo(-53, 8);
  context.lineTo(-48, -5);
  context.quadraticCurveTo(-45, -10, -35, -10);
  context.lineTo(-23, -8);
  context.lineTo(-12, -24);
  context.quadraticCurveTo(-8, -29, 0, -29);
  context.lineTo(13, -27);
  context.quadraticCurveTo(20, -25, 25, -12);
  context.lineTo(33, -8);
  context.lineTo(47, -6);
  context.quadraticCurveTo(54, -3, 55, 6);
  context.lineTo(50, 15);
  context.lineTo(-47, 15);
  context.closePath();
  context.fill();
  context.stroke();

  const glass = context.createLinearGradient(0, -28, 0, -8);
  glass.addColorStop(0, "#c8f2f4");
  glass.addColorStop(1, "#72bfd2");
  context.fillStyle = glass;
  context.strokeStyle = "rgba(151, 111, 63, .82)";
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(-18, -9);
  context.lineTo(-9, -23);
  context.quadraticCurveTo(-7, -25, -1, -25);
  context.lineTo(1, -9);
  context.closePath();
  context.fill();
  context.stroke();
  context.beginPath();
  context.moveTo(4, -9);
  context.lineTo(2, -25);
  context.lineTo(12, -23);
  context.quadraticCurveTo(17, -21, 21, -9);
  context.closePath();
  context.fill();
  context.stroke();

  context.fillStyle = "#fff4d2";
  context.fillRect(-42, -1, 83, 4);
  for (let x = -37; x < 36; x += 10) {
    context.fillStyle = "#667b80";
    context.fillRect(x, -1, 5, 4);
  }

  context.strokeStyle = "rgba(152, 100, 52, .55)";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(14, -5);
  context.lineTo(14, 14);
  context.moveTo(-18, -5);
  context.lineTo(-18, 14);
  context.stroke();

  for (const wheelX of [-31, 31]) {
    context.fillStyle = "#506778";
    context.beginPath();
    context.arc(wheelX, 15, 9, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#e5edf0";
    context.beginPath();
    context.arc(wheelX, 15, 3.5, 0, Math.PI * 2);
    context.fill();
  }

  context.fillStyle = "#fff5d5";
  context.beginPath();
  context.ellipse(50, 3, 3, 4, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#c98637";
  context.beginPath();
  context.roundRect(-4, -38, 22, 9, 3);
  context.fill();
  context.fillStyle = "#fff2c3";
  context.fillRect(-1, -36, 16, 5);
  context.fillStyle = "#94642f";
  context.font = "700 5px sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("TAXI", 7, -33.5);
  context.restore();
}

function drawPassenger(context, x, y, time, scale, showMarker, opacity = 1) {
  const bob = Math.sin(time * 4.1 + x * 0.02) * 1.5;
  context.save();
  context.translate(x, y + bob);
  context.scale(scale, scale);
  context.globalAlpha *= opacity;
  context.fillStyle = "rgba(49, 91, 106, .18)";
  context.beginPath();
  context.ellipse(0, 1, 10, 3, 0, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#5e718e";
  context.beginPath();
  context.roundRect(-5, -10, 4, 10, 2);
  context.roundRect(2, -10, 4, 10, 2);
  context.fill();
  context.fillStyle = "#e88e62";
  context.beginPath();
  context.roundRect(-7, -25, 14, 16, 5);
  context.fill();
  context.strokeStyle = "#f3bd8f";
  context.lineWidth = 3;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(-7, -20);
  context.lineTo(-11, -13);
  context.moveTo(7, -20);
  context.lineTo(10, -15);
  context.stroke();
  context.fillStyle = "#f0bd91";
  context.beginPath();
  context.arc(0, -31, 6, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#66506b";
  context.beginPath();
  context.arc(0, -33, 6, Math.PI, Math.PI * 2);
  context.fill();
  context.fillStyle = "#6b89a0";
  context.beginPath();
  context.roundRect(-13, -17, 5, 9, 2);
  context.fill();
  context.strokeStyle = "#dcebf0";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(-11, -16);
  context.lineTo(-11, -10);
  context.stroke();

  if (showMarker) {
    const pulse = 0.7 + Math.sin(time * 4.6 + x * 0.01) * 0.16;
    const glow = context.createRadialGradient(0, -54, 1, 0, -54, 17 + pulse * 4);
    glow.addColorStop(0, `rgba(255, 247, 188, ${0.72 * pulse})`);
    glow.addColorStop(1, "rgba(236, 178, 76, 0)");
    context.fillStyle = glow;
    context.beginPath();
    context.arc(0, -54, 21, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#fff4cf";
    context.strokeStyle = "#dca64d";
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(0, -54, 8, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.fillStyle = "#b17c34";
    context.font = "700 10px sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("!", 0, -53.5);
  }
  context.restore();
}

function drawDestinationMarker(context, x, y, time, passengerCount) {
  const pulse = 0.72 + Math.sin(time * 3.8 + x * 0.01) * 0.16;
  const glow = context.createRadialGradient(x, y - 51, 1, x, y - 51, 22 + pulse * 5);
  glow.addColorStop(0, `rgba(140, 239, 230, ${0.72 * pulse})`);
  glow.addColorStop(1, "rgba(74, 190, 196, 0)");
  context.fillStyle = glow;
  context.beginPath();
  context.arc(x, y - 51, 27, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = `rgba(91, 207, 204, ${0.68 + pulse * 0.2})`;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(x, y - 31);
  context.lineTo(x, y - 20);
  context.stroke();
  context.fillStyle = "#e7fffb";
  context.strokeStyle = "#42a9aa";
  context.lineWidth = 1.5;
  context.beginPath();
  context.arc(x, y - 51, 9 + pulse, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.fillStyle = "#338c91";
  context.font = "700 9px sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("↓", x, y - 50);
  context.fillStyle = "rgba(246, 255, 251, .92)";
  context.beginPath();
  context.roundRect(x - 24, y - 73, 48, 12, 6);
  context.fill();
  context.fillStyle = "#358a8e";
  context.font = "700 6px sans-serif";
  context.fillText("DESTINATION", x, y - 67);
  if (passengerCount > 1) {
    context.fillStyle = "#f4c968";
    context.beginPath();
    context.arc(x + 13, y - 61, 7, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#725226";
    context.font = "700 8px sans-serif";
    context.fillText(String(passengerCount), x + 13, y - 60.5);
  }
}

function drawBird(context, radius, time, phase) {
  const flap = Math.sin(time * 8 + phase) * radius * 0.45;
  context.fillStyle = "#5d788a";
  context.beginPath();
  context.ellipse(0, 0, radius * 0.72, radius * 0.34, 0, 0, Math.PI * 2);
  context.fill();

  context.beginPath();
  context.moveTo(-radius * 0.12, -radius * 0.08);
  context.quadraticCurveTo(-radius * 0.45, -radius * 1.1 - flap, radius * 0.48, -radius * 0.3);
  context.quadraticCurveTo(radius * 0.18, -radius * 0.05, -radius * 0.12, -radius * 0.08);
  context.fill();
  context.beginPath();
  context.moveTo(-radius * 0.12, radius * 0.08);
  context.quadraticCurveTo(-radius * 0.5, radius * 0.9 + flap, radius * 0.38, radius * 0.26);
  context.quadraticCurveTo(radius * 0.12, radius * 0.08, -radius * 0.12, radius * 0.08);
  context.fill();

  context.fillStyle = "#f4c968";
  context.beginPath();
  context.arc(radius * 0.5, -radius * 0.08, radius * 0.28, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.moveTo(radius * 0.72, -radius * 0.16);
  context.lineTo(radius, -radius * 0.02);
  context.lineTo(radius * 0.7, radius * 0.08);
  context.closePath();
  context.fill();
  context.fillStyle = "#fff";
  context.beginPath();
  context.arc(radius * 0.57, -radius * 0.16, Math.max(1.2, radius * 0.07), 0, Math.PI * 2);
  context.fill();
}

function getLightningPhase(obstacle, atTime) {
  const { period, warningDuration, activeDuration, phase } = obstacle.schedule;
  const cyclePosition = ((atTime + phase) % period + period) % period;
  if (cyclePosition < warningDuration) return "warning";
  if (cyclePosition < warningDuration + activeDuration) return "active";
  return "idle";
}

function getLightningStrikeDelay(obstacle, atTime) {
  const { period, warningDuration, phase } = obstacle.schedule;
  const cyclePosition = ((atTime + phase) % period + period) % period;
  return Math.max(0, warningDuration - cyclePosition);
}

function drawObstacle(context, obstacle, worldWidth, worldHeight, time, hazardTime) {
  const radius = obstacle.radius
    ? obstacle.radius * worldWidth
    : Math.hypot(obstacle.width * worldWidth, obstacle.height * worldHeight) / 2;
  const isRectObstacle = obstacle.type === "barrier" || obstacle.type === "lightning";
  const barrierWidth = isRectObstacle ? obstacle.width * worldWidth : 0;
  const barrierHeight = isRectObstacle ? obstacle.height * worldHeight : 0;
  context.save();
  if (obstacle.rotation) context.rotate(obstacle.rotation);
  if (obstacle.type === "cloud") {
    drawCloud(context, 0, 0, radius / 48, 0.9);
  } else if (obstacle.type === "bird") {
    drawBird(context, radius, time, obstacle.motion ? obstacle.motion.phase : 0);
  } else if (obstacle.type === "barrier") {
    const barrier = context.createLinearGradient(0, -barrierHeight / 2, 0, barrierHeight / 2);
    barrier.addColorStop(0, "#ffe09a");
    barrier.addColorStop(0.5, "#e5a84f");
    barrier.addColorStop(1, "#bd7942");
    context.fillStyle = "rgba(90, 112, 121, .18)";
    context.beginPath();
    context.roundRect(-barrierWidth / 2 - 2, -barrierHeight / 2 + 4, barrierWidth + 4, barrierHeight + 4, 5);
    context.fill();
    context.fillStyle = barrier;
    context.beginPath();
    context.roundRect(-barrierWidth / 2, -barrierHeight / 2, barrierWidth, barrierHeight, 4);
    context.fill();
    context.strokeStyle = "rgba(255, 249, 218, .92)";
    context.lineWidth = Math.max(1.5, barrierHeight * 0.12);
    context.setLineDash([barrierHeight * 0.6, barrierHeight * 0.45]);
    context.beginPath();
    context.moveTo(-barrierWidth / 2 + 4, 0);
    context.lineTo(barrierWidth / 2 - 4, 0);
    context.stroke();
    context.setLineDash([]);
  } else if (obstacle.type === "lightning") {
    const phase = getLightningPhase(obstacle, hazardTime);
    const boltColor = phase === "active" ? "#e9f8ff" : phase === "warning" ? "#ffd777" : "#b2c3d5";
    context.globalAlpha = phase === "active" ? 1 : phase === "warning" ? 0.84 : 0.3;
    context.strokeStyle = boltColor;
    context.shadowColor = boltColor;
    context.shadowBlur = phase === "active" ? 24 : phase === "warning" ? 9 : 0;
    context.lineWidth = Math.max(2.5, barrierWidth * 0.13);
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(0, -barrierHeight / 2);
    context.lineTo(-barrierWidth * 0.18, -barrierHeight * 0.14);
    context.lineTo(barrierWidth * 0.16, -barrierHeight * 0.14);
    context.lineTo(-barrierWidth * 0.14, barrierHeight * 0.2);
    context.lineTo(barrierWidth * 0.16, barrierHeight * 0.2);
    context.lineTo(0, barrierHeight / 2);
    context.stroke();
    context.shadowBlur = 0;
    if (phase === "warning") {
      const labelY = -barrierHeight / 2 - 27;
      const pulse = 0.78 + Math.sin(hazardTime * 10) * 0.12;
      context.globalAlpha = pulse;
      context.fillStyle = "rgba(73, 54, 35, .9)";
      context.beginPath();
      context.roundRect(-51, labelY - 8, 102, 16, 6);
      context.fill();
      context.strokeStyle = "#ffd777";
      context.lineWidth = 1.2;
      context.stroke();
      context.fillStyle = "#fff5d8";
      context.font = '700 8px "Manrope", "Segoe UI", sans-serif';
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(`STRIKE IN ${getLightningStrikeDelay(obstacle, hazardTime).toFixed(1)}s`, 0, labelY);
      context.globalAlpha = 1;
    }
  } else if (obstacle.type === "balloon") {
    const balloon = context.createRadialGradient(-radius * 0.25, -radius * 0.3, 1, 0, 0, radius);
    balloon.addColorStop(0, "#ffe8a4");
    balloon.addColorStop(1, "#e79a69");
    context.fillStyle = balloon;
    context.beginPath();
    context.ellipse(0, 0, radius * 0.72, radius, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#fff4d8";
    context.beginPath();
    context.moveTo(-radius * 0.2, radius * 0.9);
    context.lineTo(radius * 0.2, radius * 0.9);
    context.lineTo(0, radius * 1.2);
    context.closePath();
    context.fill();
    context.strokeStyle = "#987b67";
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(0, radius * 1.2);
    context.lineTo(0, radius * 1.75);
    context.stroke();
  } else {
    const stone = context.createLinearGradient(-radius, -radius, radius, radius);
    stone.addColorStop(0, "#9aaeb0");
    stone.addColorStop(1, "#647c86");
    context.fillStyle = stone;
    context.beginPath();
    context.moveTo(-radius * 0.95, -radius * 0.15);
    context.lineTo(-radius * 0.55, -radius * 0.88);
    context.lineTo(radius * 0.18, -radius);
    context.lineTo(radius * 0.85, -radius * 0.42);
    context.lineTo(radius, radius * 0.35);
    context.lineTo(radius * 0.38, radius * 0.88);
    context.lineTo(-radius * 0.48, radius * 0.72);
    context.closePath();
    context.fill();
  }

  if (obstacle.dangerous !== false) {
    const warningTop = isRectObstacle
      ? -barrierHeight / 2 - 16
      : -radius - 15;
    context.strokeStyle = "rgba(224, 153, 99, .86)";
    context.lineWidth = 1.5;
    context.setLineDash([3, 4]);
    context.beginPath();
    if (isRectObstacle) {
      context.roundRect(
        -barrierWidth / 2 - 7,
        -barrierHeight / 2 - 7,
        barrierWidth + 14,
        barrierHeight + 14,
        7,
      );
    } else {
      context.arc(0, 0, radius + 5, 0, Math.PI * 2);
    }
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = "#fff5d8";
    context.beginPath();
    context.moveTo(0, warningTop);
    context.lineTo(-7, warningTop + 12);
    context.lineTo(7, warningTop + 12);
    context.closePath();
    context.fill();
    context.fillStyle = "#b77e39";
    context.font = "700 9px sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("!", 0, warningTop + 6);
  }
  context.restore();
}

export function createEnvironment(
  canvas,
  motionPreference,
  touchControls,
  level,
  flightStatus,
  passengerCountElement,
  deliveryCountElement,
  scoreElement,
  missionIndicator,
  pickupButton,
  completionOverlay,
  tutorialRequired,
  healthDisplay,
  gameOverOverlay,
  deliveryObjectives,
  windDisplay,
  fuelDisplay,
  clockDisplay,
) {
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Sky Taxi needs a Canvas 2D context to draw its environment.");
  }
  if (!Array.isArray(level.platforms) || level.platforms.length === 0) {
    throw new Error(`Sky Taxi level "${level.title}" needs at least one landing platform.`);
  }
  if (!(flightStatus instanceof HTMLElement)) {
    throw new Error("Sky Taxi could not initialize its flight status display.");
  }
  if (
    !(passengerCountElement instanceof HTMLElement)
    || !(deliveryCountElement instanceof HTMLElement)
    || !(scoreElement instanceof HTMLElement)
    || !(missionIndicator instanceof HTMLElement)
    || !(pickupButton instanceof HTMLButtonElement)
    || !(completionOverlay instanceof HTMLElement)
    || !(healthDisplay instanceof HTMLElement)
    || !(gameOverOverlay instanceof HTMLElement)
    || !(deliveryObjectives instanceof HTMLOListElement)
    || !(windDisplay instanceof HTMLElement)
    || !(fuelDisplay instanceof HTMLElement)
    || !(clockDisplay instanceof HTMLElement)
  ) {
    throw new Error("Sky Taxi could not initialize its game controls and completion screen.");
  }
  if (level.obstacles !== undefined && !Array.isArray(level.obstacles)) {
    throw new Error(`Sky Taxi level "${level.title}" has an invalid obstacle list.`);
  }
  if (level.sky !== undefined && (!level.sky || typeof level.sky !== "object")) {
    throw new Error(`Sky Taxi level "${level.title}" has an invalid sky theme.`);
  }
  if (level.sky && level.sky.rain !== undefined && (
    !level.sky.rain
    || !Number.isFinite(level.sky.rain.density)
    || level.sky.rain.density <= 0
    || level.sky.rain.density > 0.001
    || !Number.isInteger(level.sky.rain.maxDrops)
    || level.sky.rain.maxDrops < 40
    || level.sky.rain.maxDrops > 180
    || !Number.isFinite(level.sky.rain.speed)
    || level.sky.rain.speed <= 0
    || !Number.isFinite(level.sky.rain.drift)
    || !Number.isFinite(level.sky.rain.opacity)
    || level.sky.rain.opacity < 0
    || level.sky.rain.opacity > 1
    || typeof level.sky.rain.color !== "string"
  )) {
    throw new Error(`Sky Taxi level "${level.title}" has invalid rain settings.`);
  }
  if (level.wind !== undefined && (
    !level.wind
    || !Number.isFinite(level.wind.angle)
    || !Number.isFinite(level.wind.strength)
    || level.wind.strength < 0
    || !Number.isFinite(level.wind.gust)
    || level.wind.gust < 0
    || level.wind.gust >= 1
    || !Number.isFinite(level.wind.gustSpeed)
    || !Number.isFinite(level.wind.directionSwing)
    || !Number.isFinite(level.wind.directionSpeed)
    || !Number.isFinite(level.wind.phase)
  )) {
    throw new Error(`Sky Taxi level "${level.title}" has invalid wind settings.`);
  }
  if (level.wind && level.wind.zones !== undefined) {
    if (!Array.isArray(level.wind.zones)) {
      throw new Error(`Sky Taxi level "${level.title}" has invalid wind zones.`);
    }
    const windZoneIds = new Set();
    for (const zone of level.wind.zones) {
      if (
        !zone
        || typeof zone.id !== "string"
        || !zone.id
        || windZoneIds.has(zone.id)
        || typeof zone.label !== "string"
        || !zone.label
        || !Number.isFinite(zone.x)
        || zone.x < 0
        || zone.x > 1
        || !Number.isFinite(zone.y)
        || zone.y < 0
        || zone.y > 1
        || !Number.isFinite(zone.width)
        || zone.width <= 0
        || zone.width > 1
        || !Number.isFinite(zone.height)
        || zone.height <= 0
        || zone.height > 1
        || !Number.isFinite(zone.angle)
        || !Number.isFinite(zone.strength)
        || zone.strength <= 0
        || (zone.gust !== undefined && (
          !Number.isFinite(zone.gust)
          || zone.gust < 0
          || zone.gust >= 1
        ))
        || (zone.directionSwing !== undefined && (
          !Number.isFinite(zone.directionSwing)
          || zone.directionSwing < 0
          || zone.directionSwing > 1
        ))
      ) {
        throw new Error(`Sky Taxi level "${level.title}" has an invalid wind zone.`);
      }
      windZoneIds.add(zone.id);
    }
  }
  if (level.turbulence !== undefined) {
    if (!level.turbulence || !Array.isArray(level.turbulence.zones)) {
      throw new Error(`Sky Taxi level "${level.title}" has invalid turbulence settings.`);
    }
    const turbulenceZoneIds = new Set();
    for (const zone of level.turbulence.zones) {
      if (
        !zone
        || typeof zone.id !== "string"
        || !zone.id
        || turbulenceZoneIds.has(zone.id)
        || typeof zone.label !== "string"
        || !zone.label
        || !Number.isFinite(zone.x)
        || zone.x < 0
        || zone.x > 1
        || !Number.isFinite(zone.y)
        || zone.y < 0
        || zone.y > 1
        || !Number.isFinite(zone.width)
        || zone.width <= 0
        || zone.width > 1
        || !Number.isFinite(zone.height)
        || zone.height <= 0
        || zone.height > 1
        || !Number.isFinite(zone.angle)
        || !Number.isFinite(zone.strength)
        || zone.strength <= 0
        || zone.strength > 240
        || !Number.isFinite(zone.duration)
        || zone.duration <= 0
        || zone.duration > 2
        || !Number.isFinite(zone.phase)
      ) {
        throw new Error(`Sky Taxi level "${level.title}" has an invalid turbulence zone.`);
      }
      turbulenceZoneIds.add(zone.id);
    }
  }
  if (level.hazardSpeed !== undefined && (
    !Number.isFinite(level.hazardSpeed)
    || level.hazardSpeed <= 0
    || level.hazardSpeed > 1.5
  )) {
    throw new Error(`Sky Taxi level "${level.title}" has an invalid hazard speed setting.`);
  }
  if (
    !level.fuel
    || !Number.isFinite(level.fuel.capacity)
    || level.fuel.capacity <= 0
    || !Number.isFinite(level.fuel.drainRate)
    || level.fuel.drainRate <= 0
  ) {
    throw new Error(`Sky Taxi level "${level.title}" has invalid fuel settings.`);
  }
  if (level.timeLimit !== undefined && (
    !Number.isFinite(level.timeLimit)
    || level.timeLimit <= 0
  )) {
    throw new Error(`Sky Taxi level "${level.title}" has an invalid countdown timer.`);
  }
  const platforms = level.platforms;
  const obstacles = level.obstacles || [];
  const skyTheme = level.sky || {};
  const rainConfig = skyTheme.rain || null;
  const wind = level.wind || null;
  const turbulenceZones = level.turbulence ? level.turbulence.zones : [];
  const fuelConfig = level.fuel;
  const hazardSpeed = level.hazardSpeed === undefined ? 1 : level.hazardSpeed;
  const missionText = missionIndicator.querySelector("[data-mission-text]");
  const progressBar = missionIndicator.querySelector("[data-level-progress]");
  const windArrow = windDisplay.querySelector("[data-wind-arrow]");
  const windLabel = windDisplay.querySelector("[data-wind-label]");
  const windCaption = windDisplay.querySelector(".wind-label small");
  const actionLabel = pickupButton.querySelector("[data-action-label]");
  const completionTitle = completionOverlay.querySelector("[data-completion-title]");
  const completionMessage = completionOverlay.querySelector("[data-completion-message]");
  const completionKicker = completionOverlay.querySelector("[data-completion-kicker]");
  const completionIcon = completionOverlay.querySelector("[data-completion-icon]");
  const completionReward = completionOverlay.querySelector("[data-completion-reward]");
  const completionRestartButton = completionOverlay.querySelector("[data-restart-level]");
  const completionNextButton = completionOverlay.querySelector("[data-next-level]");
  const completionMenuLink = completionOverlay.querySelector("[data-completion-menu]");
  const finalScore = completionOverlay.querySelector("[data-final-score]");
  const bestScore = completionOverlay.querySelector("[data-best-score]");
  const starRating = completionOverlay.querySelector("[data-star-rating]");
  const ratingStars = [...completionOverlay.querySelectorAll("[data-rating-star]")];
  const healthValue = healthDisplay.querySelector("[data-health-value]");
  const gameOverTitle = gameOverOverlay.querySelector("[data-game-over-title]");
  const gameOverMessage = gameOverOverlay.querySelector("[data-game-over-message]");
  const retryButton = gameOverOverlay.querySelector("[data-retry-game]");
  const fuelValue = fuelDisplay.querySelector("[data-fuel-value]");
  const fuelBar = fuelDisplay.querySelector("[data-fuel-bar]");
  const clockLabel = clockDisplay.querySelector("[data-clock-label]");
  const clockValue = clockDisplay.querySelector("[data-clock-value]");
  if (
    !(missionText instanceof HTMLElement)
    || !(progressBar instanceof HTMLElement)
    || !(actionLabel instanceof HTMLElement)
    || !(completionTitle instanceof HTMLElement)
    || !(completionMessage instanceof HTMLElement)
    || !(completionKicker instanceof HTMLElement)
    || !(completionIcon instanceof HTMLElement)
    || !(completionReward instanceof HTMLElement)
    || !(completionRestartButton instanceof HTMLButtonElement)
    || !(completionNextButton instanceof HTMLButtonElement)
    || !(completionMenuLink instanceof HTMLAnchorElement)
    || !(finalScore instanceof HTMLElement)
    || !(bestScore instanceof HTMLElement)
    || !(starRating instanceof HTMLElement)
    || ratingStars.length !== 3
    || !ratingStars.every((star) => star instanceof HTMLElement)
    || !(healthValue instanceof HTMLElement)
    || !(gameOverTitle instanceof HTMLElement)
    || !(gameOverMessage instanceof HTMLElement)
    || !(retryButton instanceof HTMLButtonElement)
    || !(fuelValue instanceof HTMLElement)
    || !(fuelBar instanceof HTMLElement)
    || !(clockLabel instanceof HTMLElement)
    || !(clockValue instanceof HTMLElement)
    || !(windArrow instanceof HTMLElement)
    || !(windLabel instanceof HTMLElement)
    || !(windCaption instanceof HTMLElement)
  ) {
    throw new Error("Sky Taxi could not initialize its mission, health, and recovery labels.");
  }
  for (const platform of platforms) {
    if (platform.fuelStation !== undefined && typeof platform.fuelStation !== "boolean") {
      throw new Error(`Sky Taxi platform "${platform.id}" has an invalid fuel station setting.`);
    }
    if (platform.checkpoint !== undefined && typeof platform.checkpoint !== "boolean") {
      throw new Error(`Sky Taxi platform "${platform.id}" has an invalid checkpoint setting.`);
    }
    if (platform.motion !== undefined && (
      !platform.motion
      || !["x", "y"].includes(platform.motion.axis)
      || !Number.isFinite(platform.motion.amplitude)
      || platform.motion.amplitude < 0
      || !Number.isFinite(platform.motion.speed)
      || platform.motion.speed < 0
      || !Number.isFinite(platform.motion.phase)
    )) {
      throw new Error(`Sky Taxi platform "${platform.id}" has invalid movement settings.`);
    }
    if (!platform.passenger) continue;
    if (!platform.passenger.destination || !platforms.some((target) => target.id === platform.passenger.destination)) {
      throw new Error(`Sky Taxi passenger at "${platform.id}" has no valid destination.`);
    }
    if (platform.passenger.destination === platform.id) {
      throw new Error(`Sky Taxi passenger at "${platform.id}" cannot have the same pickup and destination.`);
    }
  }
  if (!platforms.some((platform) => platform.fuelStation)) {
    throw new Error(`Sky Taxi level "${level.title}" needs at least one fuel station.`);
  }
  for (const obstacle of obstacles) {
    const isBarrier = obstacle.type === "barrier";
    const isLightning = obstacle.type === "lightning";
    const isRectObstacle = isBarrier || isLightning;
    if (
      !Number.isFinite(obstacle.x)
      || !Number.isFinite(obstacle.y)
      || !["cloud", "rock", "balloon", "bird", "barrier", "lightning"].includes(obstacle.type)
      || (isRectObstacle
        ? !Number.isFinite(obstacle.width)
          || obstacle.width <= 0
          || !Number.isFinite(obstacle.height)
          || obstacle.height <= 0
        : !Number.isFinite(obstacle.radius) || obstacle.radius <= 0)
      || (isLightning && (
        !obstacle.schedule
        || !Number.isFinite(obstacle.schedule.period)
        || obstacle.schedule.period <= 0
        || !Number.isFinite(obstacle.schedule.warningDuration)
        || obstacle.schedule.warningDuration <= 0
        || !Number.isFinite(obstacle.schedule.activeDuration)
        || obstacle.schedule.activeDuration <= 0
        || obstacle.schedule.warningDuration + obstacle.schedule.activeDuration >= obstacle.schedule.period
        || !Number.isFinite(obstacle.schedule.phase)
      ))
      || (!isLightning && obstacle.schedule !== undefined)
      || (obstacle.rotation !== undefined && !Number.isFinite(obstacle.rotation))
      || (obstacle.dangerous !== undefined && typeof obstacle.dangerous !== "boolean")
      || (obstacle.motion !== undefined && (
        !obstacle.motion
        || !["sine", "orbit"].includes(obstacle.motion.pattern || "sine")
        || !Number.isFinite(obstacle.motion.speed)
        || obstacle.motion.speed < 0
        || !Number.isFinite(obstacle.motion.phase)
        || ((obstacle.motion.pattern || "sine") === "sine" && (
          !["x", "y"].includes(obstacle.motion.axis)
          || !Number.isFinite(obstacle.motion.amplitude)
          || obstacle.motion.amplitude < 0
        ))
        || ((obstacle.motion.pattern || "sine") === "orbit" && (
          !Number.isFinite(obstacle.motion.amplitudeX)
          || obstacle.motion.amplitudeX < 0
          || !Number.isFinite(obstacle.motion.amplitudeY)
          || obstacle.motion.amplitudeY < 0
        ))
      ))
    ) {
      throw new Error(`Sky Taxi level "${level.title}" has an invalid obstacle.`);
    }
  }
  const passengers = platforms
    .filter((platform) => platform.passenger)
    .map((platform) => ({
      pickupPlatformId: platform.id,
      destinationPlatformId: platform.passenger.destination,
      offset: platform.passenger.offset,
      status: "waiting",
    }));
  if (passengers.length === 0) {
    throw new Error(`Sky Taxi level "${level.title}" needs at least one waiting passenger.`);
  }

  let width = 0;
  let height = 0;
  let worldWidth = 0;
  let worldHeight = 0;
  let pixelRatio = 1;
  let time = 0;
  let hazardTime = 0;
  let lastFrameTime = 0;
  let animationId = 0;
  let motionEnabled = !motionPreference.matches;
  let exhaustTimer = 0;
  let gameStarted = !tutorialRequired;
  let levelCompleted = false;
  let gameOver = false;
  let health = MAX_HEALTH;
  let fuelRemaining = fuelConfig.capacity;
  let timeRemaining = level.timeLimit === undefined ? null : level.timeLimit;
  let elapsedTime = 0;
  let fuelWarningLevel = 0;
  let timerWarningLevel = 0;
  let invulnerabilityTime = 0;
  let collisionAnimation = null;
  let activeDisturbance = null;
  let activeTurbulenceZoneId = null;
  let lightningStatusActive = false;
  let lightningAlertMessage = "";
  let deferredFlightStatus = null;
  let aboardCount = 0;
  let deliveredCount = 0;
  let score = 0;
  let missionBonusPoints = 0;
  let damageTaken = false;
  let checkpointPlatformId = null;
  let checkpointSnapshot = null;
  let passengerAnimation = null;
  let engineAudioElapsed = 0;
  let taxi = {
    x: 0,
    y: 0,
    velocityX: 0,
    velocityY: 0,
    rotation: 0,
    targetRotation: 0,
    throttle: 0,
    size: 0,
    phase: "flying",
    phaseTime: 0,
    visualOffsetY: 0,
    landedPlatformId: null,
    landedOffsetX: 0,
    platformContactId: null,
    contactLandable: false,
  };
  const exhaustParticles = [];
  const rainDrops = [];
  const rewardAnimations = [];
  const objectiveItems = [];
  const directionInputs = {
    up: new Set(),
    down: new Set(),
    left: new Set(),
    right: new Set(),
  };
  const touchButtons = [...touchControls.querySelectorAll("[data-direction]")];
  const camera = { x: 0, y: 0, targetX: 0, targetY: 0 };
  passengerCountElement.textContent = "0";
  deliveryCountElement.textContent = `0 / ${passengers.length}`;
  scoreElement.textContent = "0";
  missionText.textContent = `0 / ${passengers.length} delivered`;
  missionIndicator.dataset.state = "active";
  progressBar.style.width = "0%";
  pickupButton.disabled = true;
  completionOverlay.hidden = true;
  gameOverOverlay.hidden = true;
  windDisplay.hidden = !wind;
  deliveryObjectives.hidden = passengers.length < 2;
  updateHealthDisplay();
  updateFuelMeter();
  updateClockDisplay();
  updateWindIndicator();

  function renderFlightStatus(message, state) {
    if (flightStatus.textContent !== message) {
      flightStatus.textContent = message;
    }
    flightStatus.parentElement.dataset.state = state;
  }

  function setFlightStatus(message, state) {
    if (lightningStatusActive) {
      deferredFlightStatus = { message, state };
      return;
    }
    renderFlightStatus(message, state);
  }

  function setLightningFlightStatus(message, state) {
    if (!lightningStatusActive) {
      playSoundEffect("warning");
      deferredFlightStatus = {
        message: flightStatus.textContent,
        state: flightStatus.parentElement.dataset.state || "flying",
      };
      lightningStatusActive = true;
    }
    lightningAlertMessage = message;
    renderFlightStatus(message, state);
  }

  function clearLightningFlightStatus() {
    if (!lightningStatusActive) return;
    lightningStatusActive = false;
    lightningAlertMessage = "";
    const previousStatus = deferredFlightStatus;
    deferredFlightStatus = null;
    if (previousStatus) renderFlightStatus(previousStatus.message, previousStatus.state);
  }

  function updateHealthDisplay() {
    healthValue.textContent = `${health} / ${MAX_HEALTH}`;
    healthDisplay.dataset.state = health === 1
      ? "critical"
      : invulnerabilityTime > 0
        ? "damaged"
        : "healthy";
    healthDisplay.setAttribute("aria-label", `Taxi health: ${health} of ${MAX_HEALTH}`);
  }

  function updateFuelMeter() {
    const percent = Math.max(0, Math.min(100, Math.round((fuelRemaining / fuelConfig.capacity) * 100)));
    fuelValue.textContent = `${percent}%`;
    fuelBar.style.width = `${percent}%`;
    fuelDisplay.dataset.state = percent <= 10 ? "critical" : percent <= 25 ? "low" : "healthy";
    fuelDisplay.setAttribute("aria-valuenow", String(percent));
    fuelDisplay.setAttribute("aria-valuetext", `${percent}% fuel remaining`);
  }

  function updateClockDisplay() {
    const isCountdown = timeRemaining !== null;
    const seconds = Math.max(0, Math.floor(isCountdown ? timeRemaining : elapsedTime));
    const formattedTime = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    clockLabel.textContent = isCountdown ? "Time left" : "Flight time";
    clockValue.textContent = formattedTime;
    clockDisplay.dataset.state = isCountdown
      ? timeRemaining <= 10
        ? "critical"
        : timeRemaining <= 30
          ? "warning"
          : "normal"
      : "normal";
    const accessibleLabel = `${isCountdown ? "Time remaining" : "Flight time"}: ${formattedTime}`;
    if (clockDisplay.getAttribute("aria-label") !== accessibleLabel) {
      clockDisplay.setAttribute("aria-label", accessibleLabel);
    }
  }

  function updateFuelWarning() {
    const warningLevel = fuelRemaining <= fuelConfig.capacity * 0.1
      ? 2
      : fuelRemaining <= fuelConfig.capacity * 0.25
        ? 1
        : 0;
    if (warningLevel <= fuelWarningLevel) return;
    fuelWarningLevel = warningLevel;
    setFlightStatus(
      warningLevel === 2 ? "Critical fuel — land at a marked refuel station now" : "Low fuel — land at a marked refuel station",
      warningLevel === 2 ? "fuel-critical" : "fuel-low",
    );
    playSoundEffect("warning");
  }

  function consumeFuel(amount) {
    if (amount <= 0 || gameOver) return true;
    fuelRemaining = Math.max(0, fuelRemaining - amount);
    updateFuelMeter();
    if (fuelRemaining === 0) {
      finishGame("fuel");
      return false;
    }
    updateFuelWarning();
    return true;
  }

  function refuelAtPlatform(platform) {
    if (!platform || !platform.fuelStation || fuelRemaining >= fuelConfig.capacity) return false;
    fuelRemaining = fuelConfig.capacity;
    fuelWarningLevel = 0;
    updateFuelMeter();
    return true;
  }

  function updateMissionClock(delta) {
    if (!gameStarted) return;
    if (timeRemaining === null) {
      elapsedTime += delta;
      updateClockDisplay();
      return;
    }
    timeRemaining = Math.max(0, timeRemaining - delta);
    updateClockDisplay();
    if (timeRemaining === 0) {
      finishGame("time");
      return;
    }
    const warningLevel = timeRemaining <= 10 ? 2 : timeRemaining <= 30 ? 1 : 0;
    if (warningLevel <= timerWarningLevel) return;
    timerWarningLevel = warningLevel;
    setFlightStatus(
      warningLevel === 2 ? "Only seconds left — finish the delivery now" : "Mission time is running low",
      warningLevel === 2 ? "time-critical" : "time-warning",
    );
    playSoundEffect("warning");
  }

  function clearMovementInputs() {
    for (const [direction, sources] of Object.entries(directionInputs)) {
      sources.clear();
      const button = touchButtons.find((candidate) => candidate.dataset.direction === direction);
      if (button) button.classList.remove("is-pressed");
    }
  }

  function finishGame(reason) {
    const failureMessages = {
      health: {
        title: "Taxi out of health",
        message: "Your taxi needs a quick repair. Try again and steer clear of the marked hazards.",
        status: "Out of health — retry or return to the menu",
        state: "damage",
      },
      fuel: {
        title: "Out of fuel",
        message: "Your taxi ran out of fuel before reaching a station. Retry and refuel at marked platforms.",
        status: "Out of fuel — retry and land at a fuel station",
        state: "fuel-empty",
      },
      time: {
        title: "Time has run out",
        message: "The mission countdown reached zero. Retry and complete the deliveries before time expires.",
        status: "Mission time expired — retry the flight",
        state: "time-critical",
      },
    };
    const failure = failureMessages[reason];
    if (!failure) throw new Error(`Sky Taxi received an unknown mission failure reason "${reason}".`);
    clearLightningFlightStatus();
    gameOver = true;
    gameStarted = false;
    taxi.phase = "crashed";
    taxi.velocityX = 0;
    taxi.velocityY = 0;
    taxi.throttle = 0;
    activeDisturbance = null;
    clearMovementInputs();
    pickupButton.disabled = true;
    gameOverTitle.textContent = failure.title;
    gameOverMessage.textContent = failure.message;
    retryButton.textContent = checkpointSnapshot ? "Retry from checkpoint" : "Retry level";
    gameOverOverlay.hidden = false;
    setFlightStatus(failure.status, failure.state);
    playSoundEffect("failure");
    gameOverTitle.focus({ preventScroll: true });
  }

  function retryFromCheckpoint() {
    if (!checkpointSnapshot) return false;
    const platform = getCurrentPlatform(checkpointSnapshot.platformId);
    if (!platform) {
      throw new Error(`Sky Taxi checkpoint "${checkpointSnapshot.platformId}" is no longer available.`);
    }

    const bounds = getPlatformBounds(platform, worldWidth, worldHeight, time);
    passengers.forEach((passenger, index) => {
      passenger.status = checkpointSnapshot.passengerStatuses[index];
    });
    aboardCount = checkpointSnapshot.aboardCount;
    deliveredCount = checkpointSnapshot.deliveredCount;
    score = checkpointSnapshot.score;
    missionBonusPoints = checkpointSnapshot.missionBonusPoints;
    damageTaken = checkpointSnapshot.damageTaken;
    health = MAX_HEALTH;
    fuelRemaining = checkpointSnapshot.fuelRemaining;
    timeRemaining = checkpointSnapshot.timeRemaining;
    elapsedTime = checkpointSnapshot.elapsedTime;
    fuelWarningLevel = checkpointSnapshot.fuelWarningLevel;
    timerWarningLevel = checkpointSnapshot.timerWarningLevel;
    invulnerabilityTime = INVULNERABILITY_DURATION;
    gameOver = false;
    gameStarted = true;
    levelCompleted = false;
    passengerAnimation = null;
    collisionAnimation = null;
    exhaustParticles.length = 0;
    rewardAnimations.length = 0;
    taxi.x = bounds.x + checkpointSnapshot.offsetX;
    taxi.y = bounds.top - taxi.size * 0.3;
    taxi.velocityX = 0;
    taxi.velocityY = 0;
    taxi.rotation = 0;
    taxi.targetRotation = 0;
    taxi.throttle = 0;
    taxi.phase = "landed";
    taxi.phaseTime = 0;
    taxi.visualOffsetY = 0;
    taxi.landedPlatformId = platform.id;
    taxi.landedOffsetX = checkpointSnapshot.offsetX;
    taxi.platformContactId = null;
    taxi.contactLandable = false;
    clearMovementInputs();
    gameOverOverlay.hidden = true;
    updateHealthDisplay();
    updateFuelMeter();
    updateClockDisplay();
    updatePassengerHud();
    updateMissionIndicator();
    updateInteractionButton();
    setFlightStatus(`Checkpoint restored at ${getPlatformName(platform.id)}`, "checkpoint");
    camera.targetX = taxi.x;
    camera.targetY = taxi.y;
    clampCamera();
    camera.x = camera.targetX;
    camera.y = camera.targetY;
    return true;
  }

  function applyDamage(normalX, normalY) {
    if (gameOver || levelCompleted || invulnerabilityTime > 0) return;

    health = Math.max(0, health - 1);
    damageTaken = true;
    awardPoints(-COLLISION_PENALTY, "COLLISION");
    invulnerabilityTime = INVULNERABILITY_DURATION;
    collisionAnimation = {
      x: taxi.x - normalX * taxi.size * 0.24,
      y: taxi.y - normalY * taxi.size * 0.24,
      normalX,
      normalY,
      elapsed: 0,
    };
    updateHealthDisplay();
    playSoundEffect("collision");

    if (health === 0) {
      finishGame("health");
      return;
    }
    setFlightStatus(`Taxi damaged! ${health} health remaining — recover briefly`, "damage");
  }

  function getWaitingPassenger(platformId) {
    return passengers.find((passenger) => passenger.pickupPlatformId === platformId && passenger.status === "waiting");
  }

  function getPassengerForDelivery(platformId) {
    return passengers.find((passenger) => (
      passenger.destinationPlatformId === platformId && passenger.status === "aboard"
    ));
  }

  function getPassengerPosition(passenger) {
    const platform = getCurrentPlatform(passenger.pickupPlatformId);
    if (!platform) return null;
    const bounds = getPlatformBounds(platform, worldWidth, worldHeight, time);
    return {
      x: bounds.x + bounds.zoneWidth * passenger.offset,
      y: bounds.top + 2,
    };
  }

  function getDestinationPosition(passenger) {
    const platform = getCurrentPlatform(passenger.destinationPlatformId);
    if (!platform) return null;
    const bounds = getPlatformBounds(platform, worldWidth, worldHeight, time);
    return { x: bounds.x, y: bounds.top + 2 };
  }

  function getPlatformName(platformId) {
    const platform = getCurrentPlatform(platformId);
    if (!platform) return "the marked platform";
    return platform.id
      .split("-")
      .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
      .join(" ");
  }

  function initializeDeliveryObjectives() {
    deliveryObjectives.replaceChildren();
    if (passengers.length < 2) return;

    passengers.forEach((passenger, index) => {
      const item = document.createElement("li");
      const number = document.createElement("span");
      const route = document.createElement("span");
      number.className = "objective-number";
      number.textContent = String(index + 1).padStart(2, "0");
      route.className = "objective-route";
      route.textContent = `${getPlatformName(passenger.pickupPlatformId)} → ${getPlatformName(passenger.destinationPlatformId)}`;
      item.dataset.state = passenger.status;
      item.append(number, route);
      deliveryObjectives.append(item);
      objectiveItems.push(item);
    });
  }

  function updateDeliveryObjectives() {
    passengers.forEach((passenger, index) => {
      const item = objectiveItems[index];
      if (!item) return;
      item.dataset.state = passenger.status;
      item.firstElementChild.textContent = passenger.status === "delivered"
        ? "✓"
        : passenger.status === "aboard"
          ? "●"
          : String(index + 1).padStart(2, "0");
    });
  }

  function saveCheckpointSnapshot(platform) {
    const bounds = getPlatformBounds(platform, worldWidth, worldHeight, time);
    checkpointSnapshot = {
      platformId: platform.id,
      offsetX: taxi.x - bounds.x,
      passengerStatuses: passengers.map((passenger) => passenger.status),
      aboardCount,
      deliveredCount,
      score,
      missionBonusPoints,
      damageTaken,
      fuelRemaining,
      timeRemaining,
      elapsedTime,
      fuelWarningLevel,
      timerWarningLevel,
    };
  }

  function updateCheckpointSnapshot() {
    if (taxi.phase !== "landed" || taxi.landedPlatformId !== checkpointPlatformId) return;
    const platform = getCurrentPlatform(checkpointPlatformId);
    if (platform) saveCheckpointSnapshot(platform);
  }

  function activateCheckpoint(platform) {
    if (!platform || !platform.checkpoint || checkpointPlatformId === platform.id) return false;
    checkpointPlatformId = platform.id;
    saveCheckpointSnapshot(platform);
    retryButton.textContent = "Retry from checkpoint";
    return true;
  }

  function getTurbulenceZone(position = taxi) {
    const positionX = position.x / worldWidth;
    const positionY = position.y / worldHeight;
    return turbulenceZones.find((candidate) => (
      Math.abs(positionX - candidate.x) <= candidate.width / 2
      && Math.abs(positionY - candidate.y) <= candidate.height / 2
    )) || null;
  }

  function getWindState(atTime = hazardTime, position = taxi) {
    if (!wind && turbulenceZones.length === 0) return null;
    const positionX = position.x / worldWidth;
    const positionY = position.y / worldHeight;
    const zone = wind && wind.zones
      ? wind.zones.find((candidate) => (
        Math.abs(positionX - candidate.x) <= candidate.width / 2
        && Math.abs(positionY - candidate.y) <= candidate.height / 2
      ))
      : null;
    const turbulenceZone = getTurbulenceZone(position);
    if (!wind) return { direction: 0, force: 0, zone: null, turbulenceZone };
    const phase = atTime * wind.gustSpeed + wind.phase;
    const directionSwing = zone && zone.directionSwing !== undefined
      ? zone.directionSwing
      : zone
        ? Math.min(wind.directionSwing, 0.12)
        : wind.directionSwing;
    const gust = zone && zone.gust !== undefined ? zone.gust : wind.gust;
    const direction = (zone ? zone.angle : wind.angle)
      + Math.sin(atTime * wind.directionSpeed + wind.phase) * directionSwing;
    return {
      direction,
      force: (zone ? zone.strength : wind.strength) * (1 + Math.sin(phase) * gust),
      zone,
      turbulenceZone,
    };
  }

  function updateWindIndicator() {
    if (!wind) return;
    const windState = getWindState();
    const directions = ["E", "SE", "S", "SW", "W", "NW", "N", "NE"];
    const directionIndex = ((Math.round(windState.direction / (Math.PI / 4)) % directions.length)
      + directions.length) % directions.length;
    const direction = directions[directionIndex];
    windArrow.style.transform = `rotate(${windState.direction}rad)`;
    windLabel.textContent = direction;
    windCaption.textContent = windState.turbulenceZone
      ? `${windState.turbulenceZone.label} turbulence`
      : windState.zone
        ? windState.zone.label
        : "Wind";
    const accessibleLabel = windState.turbulenceZone
      ? `${windState.turbulenceZone.label} turbulence; wind pushing ${direction}`
      : windState.zone
        ? `${windState.zone.label} gust zone pushing ${direction}`
        : `Wind pushing ${direction}`;
    if (windDisplay.getAttribute("aria-label") !== accessibleLabel) {
      windDisplay.setAttribute("aria-label", accessibleLabel);
    }
  }

  function updateLightningWarning() {
    if (!gameStarted || gameOver || levelCompleted) {
      clearLightningFlightStatus();
      return;
    }

    const activeLightning = obstacles.find((obstacle) => (
      obstacle.type === "lightning" && getLightningPhase(obstacle, hazardTime) === "active"
    ));
    const warningLightning = obstacles.find((obstacle) => (
      obstacle.type === "lightning" && getLightningPhase(obstacle, hazardTime) === "warning"
    ));
    const obstacle = activeLightning || warningLightning;
    if (!obstacle) {
      clearLightningFlightStatus();
      return;
    }

    const isActive = Boolean(activeLightning);
    const message = isActive
      ? "Lightning strike active — stay clear of marked lanes"
      : `Lightning strike in ${Math.max(1, Math.ceil(getLightningStrikeDelay(obstacle, hazardTime)))}s — clear the marked lane`;
    if (message === lightningAlertMessage) return;
    setLightningFlightStatus(message, isActive ? "lightning-active" : "lightning-warning");
  }

  function updateTurbulence(delta) {
    const zone = getTurbulenceZone();
    if (!zone) {
      activeTurbulenceZoneId = null;
    } else if (zone.id !== activeTurbulenceZoneId) {
      activeTurbulenceZoneId = zone.id;
      activeDisturbance = { zone, elapsed: 0 };
      setFlightStatus(`${zone.label} turbulence — expect a brief movement drift`, "turbulence");
    }

    if (!activeDisturbance) return;
    activeDisturbance.elapsed += delta;
    if (activeDisturbance.elapsed >= activeDisturbance.zone.duration) {
      activeDisturbance = null;
      return;
    }

    const { zone: disturbanceZone, elapsed } = activeDisturbance;
    const progress = elapsed / disturbanceZone.duration;
    const force = disturbanceZone.strength
      * (1 - progress)
      * (0.76 + Math.sin(elapsed * 18 + disturbanceZone.phase) * 0.24);
    taxi.velocityX += Math.cos(disturbanceZone.angle) * force * delta;
    taxi.velocityY += Math.sin(disturbanceZone.angle) * force * delta;
  }

  initializeDeliveryObjectives();

  function getLandedStatus() {
    if (getPassengerForDelivery(taxi.landedPlatformId)) {
      return "Destination reached — press E to drop off";
    }
    if (getWaitingPassenger(taxi.landedPlatformId)) {
      return aboardCount > 0
        ? "Passenger waiting — follow destination markers to deliver"
        : "Passenger waiting — press E or Pick up passenger";
    }
    return aboardCount > 0
      ? "Wrong stop — follow your glowing destination marker"
      : "Landed safely — press a direction to take off";
  }

  function updatePassengerHud() {
    passengerCountElement.textContent = String(aboardCount);
    deliveryCountElement.textContent = `${deliveredCount} / ${passengers.length}`;
    scoreElement.textContent = String(score);
  }

  function awardPoints(points, label, x = taxi.x, y = taxi.y, isBonus = false) {
    if (!Number.isInteger(points)) {
      throw new Error(`Sky Taxi received an invalid score change for "${label}".`);
    }

    const previousScore = score;
    score = Math.max(0, score + points);
    const scoreChange = score - previousScore;
    scoreElement.textContent = String(score);

    if (isBonus && scoreChange > 0) missionBonusPoints += scoreChange;
    if (scoreChange !== 0) {
      rewardAnimations.push({ x, y, scoreChange, label, elapsed: 0 });
    }
  }

  function calculateLandingBonus(bounds, impactSpeed) {
    const zoneHalfWidth = Math.max(bounds.zoneWidth / 2, 1);
    const alignment = Math.max(0, 1 - Math.abs(taxi.x - bounds.x) / zoneHalfWidth);
    const control = Math.max(0, 1 - Math.min(impactSpeed, 140) / 140);
    return LANDING_BONUS_BASE
      + Math.round(alignment * LANDING_ACCURACY_BONUS)
      + Math.round(control * LANDING_CONTROL_BONUS);
  }

  function updateMissionIndicator() {
    const complete = deliveredCount === passengers.length;
    updateDeliveryObjectives();
    missionText.textContent = complete
      ? "Mission complete!"
      : `${deliveredCount} / ${passengers.length} delivered`;
    missionIndicator.dataset.state = complete ? "complete" : "active";
    progressBar.style.width = `${(deliveredCount / passengers.length) * 100}%`;
  }

  function completeLevel() {
    if (levelCompleted) return;

    if (!damageTaken) {
      awardPoints(CLEAN_MISSION_BONUS * passengers.length, "DAMAGE-FREE BONUS", taxi.x, taxi.y, true);
    }
    const timeBonus = timeRemaining === null
      ? 0
      : Math.floor(timeRemaining * TIMER_BONUS_PER_SECOND);
    if (timeBonus > 0) awardPoints(timeBonus, "TIME BONUS", taxi.x, taxi.y, true);

    clearLightningFlightStatus();
    levelCompleted = true;
    gameStarted = false;
    playSoundEffect("victory");
    const twoStarThreshold = passengers.length * 150;
    const threeStarThreshold = passengers.length * 200 + 100;
    const stars = score >= threeStarThreshold ? 3 : score >= twoStarThreshold ? 2 : 1;
    let savedProgress = null;
    try {
      savedProgress = saveLevelResult(level.id, score, stars);
    } catch (error) {
      console.error("Sky Taxi could not save player progress.", error);
      setFlightStatus("Mission complete, but progress could not be saved.", "save-error");
    }

    const finalVictory = level.id === LEVELS[LEVELS.length - 1].id
      && savedProgress !== null
      && LEVELS.every((candidate) => savedProgress.completedLevels.includes(candidate.id));
    completionOverlay.dataset.variant = finalVictory ? "final-victory" : "level-complete";
    completionIcon.textContent = finalVictory ? "♛" : "✦";
    completionKicker.textContent = finalVictory ? "GRAND FINALE · SKY TAXI CHAMPION" : "FLIGHT COMPLETE";
    completionTitle.textContent = finalVictory
      ? "The Sky Kingdom Is Yours!"
      : `${level.title} complete!`;
    completionMessage.textContent = finalVictory
      ? "All five skies are complete. The kingdom is united, and every passenger is safely home."
      : passengers.length === 1
        ? "Your passenger made it home safely. Beautiful flying!"
        : "Every passenger made it home safely. Beautiful flying!";
    if (!savedProgress) {
      completionMessage.textContent += " Your score could not be saved on this device.";
    }
    completionRestartButton.hidden = finalVictory;
    const hasNextLevel = LEVELS.some((candidate) => (
      candidate.id > level.id && candidate.status === "Playable"
    ));
    completionNextButton.textContent = finalVictory
      ? "Play Again"
      : hasNextLevel
        ? "Next level"
        : "Main menu";
    completionMenuLink.textContent = finalVictory ? "Main Menu" : "Return to main menu";
    finalScore.textContent = score.toLocaleString();
    bestScore.textContent = savedProgress
      ? savedProgress.bestScores[String(level.id)].toLocaleString()
      : "Not saved";
    completionReward.textContent = `+${missionBonusPoints.toLocaleString()} bonus points`;
    ratingStars.forEach((star, index) => {
      star.classList.toggle("is-earned", index < stars);
      star.style.setProperty("--star-delay", `${index * 120}ms`);
    });
    starRating.setAttribute("aria-label", `${stars} out of 3 stars`);
    completionOverlay.hidden = false;
    completionTitle.focus({ preventScroll: true });
  }

  function updateInteractionButton() {
    const canInteract = gameStarted && !levelCompleted && taxi.phase === "landed" && !passengerAnimation;
    const canDeliver = canInteract && getPassengerForDelivery(taxi.landedPlatformId);
    const canCollect = canInteract && getWaitingPassenger(taxi.landedPlatformId);
    const action = canDeliver ? "dropoff" : canCollect ? "pickup" : "";
    pickupButton.disabled = !action;
    actionLabel.textContent = action === "dropoff"
      ? "Drop off passenger"
      : action === "pickup"
        ? "Pick up passenger"
        : taxi.phase !== "landed"
          ? "Land to interact"
          : aboardCount > 0
            ? "Follow destination marker"
            : "No passenger here";
    const accessibleLabel = action === "dropoff"
      ? "Drop off passenger at destination"
      : action === "pickup"
        ? "Pick up waiting passenger"
        : taxi.phase !== "landed"
          ? "Passenger interaction is available after a safe landing"
          : aboardCount > 0
            ? "Land on the glowing destination marker to drop off"
            : "There is no passenger waiting at this platform";
    pickupButton.setAttribute("aria-label", accessibleLabel);
  }

  function collectPassenger() {
    if (taxi.phase !== "landed") return;
    const passenger = getWaitingPassenger(taxi.landedPlatformId);
    if (!passenger) return;
    const position = getPassengerPosition(passenger);
    if (!position) return;

    passenger.status = "aboard";
    aboardCount += 1;
    awardPoints(PICKUP_REWARD, "PICKUP", position.x, position.y);
    passengerAnimation = {
      kind: "pickup",
      fromX: position.x,
      fromY: position.y,
      elapsed: 0,
    };
    updateCheckpointSnapshot();
    updatePassengerHud();
    updateDeliveryObjectives();
    updateInteractionButton();
    setFlightStatus(`Passenger aboard — follow the ${getPlatformName(passenger.destinationPlatformId)} marker`, "pickup");
    playSoundEffect("pickup");
  }

  function deliverPassenger(passenger) {
    if (
      taxi.phase !== "landed"
      || passenger.status !== "aboard"
      || passenger.destinationPlatformId !== taxi.landedPlatformId
    ) return;
    const position = getDestinationPosition(passenger);
    if (!position) return;

    passenger.status = "delivered";
    aboardCount -= 1;
    deliveredCount += 1;
    awardPoints(DELIVERY_REWARD, "DELIVERY", position.x, position.y);
    passengerAnimation = {
      kind: "delivery",
      fromX: taxi.x,
      fromY: taxi.y,
      toX: position.x,
      toY: position.y,
      elapsed: 0,
    };
    updateCheckpointSnapshot();
    updatePassengerHud();
    updateMissionIndicator();
    updateInteractionButton();
    const message = deliveredCount === passengers.length
      ? `Mission complete! +${DELIVERY_REWARD} points`
      : `Delivered! +${DELIVERY_REWARD} points · ${deliveredCount}/${passengers.length}`;
    setFlightStatus(message, "delivery");
    playSoundEffect("dropoff");
    if (deliveredCount === passengers.length) completeLevel();
  }

  function handlePassengerAction() {
    if (!gameStarted || levelCompleted || taxi.phase !== "landed" || passengerAnimation) return;
    const passenger = getPassengerForDelivery(taxi.landedPlatformId);
    if (passenger) {
      deliverPassenger(passenger);
      return;
    }
    collectPassenger();
  }

  function updatePassengerAnimation(delta) {
    if (!passengerAnimation) return;
    passengerAnimation.elapsed += delta;
    if (passengerAnimation.elapsed >= 0.7) {
      passengerAnimation = null;
      updateInteractionButton();
    }
  }

  function drawPassengers(cameraX, cameraY) {
    context.save();
    context.translate(width / 2 - cameraX, height / 2 - cameraY);
    for (const passenger of passengers) {
      if (passenger.status !== "waiting") continue;
      const position = getPassengerPosition(passenger);
      if (!position) continue;
      drawPassenger(context, position.x, position.y, time, Math.min(1, taxi.size / 100), true);
    }

    if (passengerAnimation) {
      const progress = Math.min(passengerAnimation.elapsed / 0.7, 1);
      const eased = 1 - (1 - progress) ** 2;
      const targetX = passengerAnimation.kind === "pickup" ? taxi.x : passengerAnimation.toX;
      const targetY = passengerAnimation.kind === "pickup" ? taxi.y - taxi.size * 0.16 : passengerAnimation.toY;
      const x = passengerAnimation.fromX + (targetX - passengerAnimation.fromX) * eased;
      const y = passengerAnimation.fromY + (targetY - passengerAnimation.fromY) * eased
        - Math.sin(progress * Math.PI) * 20;
      drawPassenger(
        context,
        x,
        y,
        time,
        Math.min(1, taxi.size / 100),
        false,
        1 - progress,
      );
    }

    const destinations = new Map();
    for (const passenger of passengers) {
      if (passenger.status !== "aboard") continue;
      destinations.set(
        passenger.destinationPlatformId,
        (destinations.get(passenger.destinationPlatformId) || 0) + 1,
      );
    }
    for (const [platformId, count] of destinations) {
      const platform = getCurrentPlatform(platformId);
      if (!platform) continue;
      const bounds = getPlatformBounds(platform, worldWidth, worldHeight, time);
      drawDestinationMarker(context, bounds.x, bounds.top, time, count);
    }
    context.restore();
  }

  function setTaxiSize() {
    taxi.size = Math.min(120, Math.max(82, width * 0.12));
  }

  function clampCamera() {
    camera.targetX = Math.max(width / 2, Math.min(worldWidth - width / 2, camera.targetX));
    camera.targetY = Math.max(height / 2, Math.min(worldHeight - height / 2, camera.targetY));
  }

  function clampTaxi() {
    const margin = taxi.size * 0.6;
    const minX = Math.min(margin, worldWidth / 2);
    const maxX = Math.max(minX, worldWidth - margin);
    const minY = Math.min(margin, worldHeight / 2);
    const maxY = Math.max(minY, worldHeight - margin);
    if (taxi.x < minX || taxi.x > maxX) taxi.velocityX = 0;
    if (taxi.y < minY || taxi.y > maxY) taxi.velocityY = 0;
    taxi.x = Math.max(minX, Math.min(maxX, taxi.x));
    taxi.y = Math.max(minY, Math.min(maxY, taxi.y));
  }

  function getCurrentPlatform(platformId) {
    return platforms.find((platform) => platform.id === platformId);
  }

  function updatePlatformRideHeight() {
    if (taxi.phase === "flying") return;
    const platform = getCurrentPlatform(taxi.landedPlatformId);
    if (!platform) return;
    const bounds = getPlatformBounds(platform, worldWidth, worldHeight, time);
    taxi.x = bounds.x + taxi.landedOffsetX;
    taxi.y = bounds.top - taxi.size * 0.3;
  }

  function beginLanding(platform, bounds, impactSpeed) {
    const landingBonus = calculateLandingBonus(bounds, impactSpeed);
    awardPoints(landingBonus, "PRECISE LANDING", taxi.x, taxi.y, true);
    activeDisturbance = null;
    const turbulenceZone = getTurbulenceZone();
    activeTurbulenceZoneId = turbulenceZone ? turbulenceZone.id : null;
    taxi.phase = "landing";
    taxi.phaseTime = 0;
    taxi.landedPlatformId = platform.id;
    taxi.landedOffsetX = taxi.x - bounds.x;
    taxi.platformContactId = null;
    taxi.contactLandable = false;
    taxi.y = bounds.top - taxi.size * 0.3;
    taxi.velocityX = 0;
    taxi.velocityY = 0;
    taxi.targetRotation = 0;
    updateInteractionButton();
    setFlightStatus("Landing gently…", "landing");
    playSoundEffect("landing");
  }

  function resolvePlatformCollisions(previousX, previousY) {
    if (taxi.phase !== "flying") return;

    const previousBounds = getPolygonBounds(
      getTaxiCollisionPolygon(previousX, previousY, taxi.size, taxi.rotation),
    );
    let taxiPolygon = getTaxiCollisionPolygon(taxi.x, taxi.y, taxi.size, taxi.rotation);
    let taxiBounds = getPolygonBounds(taxiPolygon);

    if (taxi.platformContactId) {
      const contactPlatform = getCurrentPlatform(taxi.platformContactId);
      const contactBounds = contactPlatform
        ? getPlatformBounds(contactPlatform, worldWidth, worldHeight, time)
        : null;
      const stillOnPlatform = contactBounds
        && Math.abs(taxiBounds.bottom - contactBounds.top) <= 4
        && taxiBounds.right > contactBounds.x - contactBounds.width / 2
        && taxiBounds.left < contactBounds.x + contactBounds.width / 2;
      if (!stillOnPlatform) {
        taxi.platformContactId = null;
        taxi.contactLandable = false;
      }
    }

    for (const platform of platforms) {
      const bounds = getPlatformBounds(platform, worldWidth, worldHeight, time);
      const platformLeft = bounds.x - bounds.width / 2;
      const platformRight = bounds.x + bounds.width / 2;
      const platformBottom = bounds.top + bounds.height;
      const platformPolygon = [
        { x: platformLeft, y: bounds.top },
        { x: platformRight, y: bounds.top },
        { x: platformRight, y: platformBottom },
        { x: platformLeft, y: platformBottom },
      ];
      const contact = getPolygonContact(taxiPolygon, platformPolygon);
      const horizontalOverlap = taxiBounds.right > platformLeft && taxiBounds.left < platformRight;
      const verticalOverlap = taxiBounds.bottom > bounds.top && taxiBounds.top < platformBottom;

      const crossingTop = contact
        && previousBounds.bottom <= bounds.top + 2
        && taxiBounds.bottom >= bounds.top
        && taxi.velocityY >= 0
        && horizontalOverlap;
      if (crossingTop) {
        const taxiHalfWidth = Math.max(taxi.x - taxiBounds.left, taxiBounds.right - taxi.x);
        const zoneHalfWidth = bounds.zoneWidth / 2 - taxiHalfWidth * 0.3;
        const insideLandingZone = Math.abs(taxi.x - bounds.x) <= zoneHalfWidth;
        const impactSpeed = Math.hypot(taxi.velocityX, taxi.velocityY);
        const verticalImpactSpeed = Math.abs(taxi.velocityY);
        const newContact = taxi.platformContactId !== platform.id;
        if (newContact) {
          taxi.platformContactId = platform.id;
          taxi.contactLandable = impactSpeed <= 130 && Math.abs(taxi.velocityY) <= 105;
        } else if (!taxi.contactLandable && Math.hypot(taxi.velocityX, taxi.velocityY) <= 100) {
          taxi.contactLandable = true;
        }
        taxi.y += bounds.top - taxiBounds.bottom;
        taxi.velocityY = 0;
        if (insideLandingZone && newContact && verticalImpactSpeed > 105) {
          taxi.y -= 3;
          taxi.velocityY = -Math.min(90, verticalImpactSpeed * 0.22);
          taxi.platformContactId = null;
          taxi.contactLandable = false;
          setFlightStatus("Hard landing — ease off and make another approach", "approach");
          continue;
        }
        if (insideLandingZone && taxi.contactLandable && impactSpeed <= 130) {
          beginLanding(platform, bounds, impactSpeed);
        } else {
          if (newContact) taxi.velocityX *= 0.72;
          if (insideLandingZone) {
            const message = taxi.contactLandable
              ? "Ease off to land softly on the glowing pad"
              : "Too fast — steer clear and approach the glowing pad gently";
            setFlightStatus(message, "approach");
          } else {
            setFlightStatus("Aim for the glowing center pad", "approach");
          }
        }
        if (taxi.phase !== "flying") return;
        continue;
      }

      const crossingUnderside = contact
        && previousBounds.top >= platformBottom
        && taxiBounds.top <= platformBottom
        && taxi.velocityY < 0
        && horizontalOverlap;
      if (crossingUnderside) {
        taxi.y += platformBottom - taxiBounds.top;
        taxi.velocityY = 0;
        return;
      }

      if (contact && verticalOverlap && previousBounds.right <= platformLeft && taxiBounds.right >= platformLeft) {
        taxi.x += platformLeft - taxiBounds.right;
        taxi.velocityX = 0;
        return;
      }
      if (contact && verticalOverlap && previousBounds.left >= platformRight && taxiBounds.left <= platformRight) {
        taxi.x += platformRight - taxiBounds.left;
        taxi.velocityX = 0;
        return;
      }

      if (!contact) continue;

      if (contact.normalY < -0.55) {
        const taxiHalfWidth = Math.max(taxi.x - taxiBounds.left, taxiBounds.right - taxi.x);
        const zoneHalfWidth = bounds.zoneWidth / 2 - taxiHalfWidth * 0.3;
        const insideLandingZone = Math.abs(taxi.x - bounds.x) <= zoneHalfWidth;
        const impactSpeed = Math.hypot(taxi.velocityX, taxi.velocityY);
        const verticalImpactSpeed = Math.abs(taxi.velocityY);
        const newContact = taxi.platformContactId !== platform.id;
        if (newContact) {
          taxi.platformContactId = platform.id;
          taxi.contactLandable = impactSpeed <= 130 && Math.abs(taxi.velocityY) <= 105;
        } else if (!taxi.contactLandable && Math.hypot(taxi.velocityX, taxi.velocityY) <= 100) {
          taxi.contactLandable = true;
        }
        taxi.y += bounds.top - taxiBounds.bottom;
        taxi.velocityY = 0;
        if (insideLandingZone && newContact && verticalImpactSpeed > 105) {
          taxi.y -= 3;
          taxi.velocityY = -Math.min(90, verticalImpactSpeed * 0.22);
          taxi.platformContactId = null;
          taxi.contactLandable = false;
          setFlightStatus("Hard landing — ease off and make another approach", "approach");
          return;
        }
        if (insideLandingZone && taxi.contactLandable && impactSpeed <= 130) {
          beginLanding(platform, bounds, impactSpeed);
        } else if (insideLandingZone) {
          setFlightStatus("Too fast — approach the glowing pad gently", "approach");
        } else {
          setFlightStatus("Aim for the glowing center pad", "approach");
        }
      } else {
        taxi.x += contact.normalX * (contact.penetration + 0.5);
        taxi.y += contact.normalY * (contact.penetration + 0.5);
        const velocityIntoPlatform = taxi.velocityX * contact.normalX + taxi.velocityY * contact.normalY;
        if (velocityIntoPlatform < 0) {
          taxi.velocityX -= velocityIntoPlatform * contact.normalX;
          taxi.velocityY -= velocityIntoPlatform * contact.normalY;
        }
      }
      return;
    }

    for (const platform of platforms) {
      const bounds = getPlatformBounds(platform, worldWidth, worldHeight, time);
      taxiPolygon = getTaxiCollisionPolygon(taxi.x, taxi.y, taxi.size, taxi.rotation);
      taxiBounds = getPolygonBounds(taxiPolygon);
      const taxiHalfWidth = Math.max(taxi.x - taxiBounds.left, taxiBounds.right - taxi.x);
      const zoneHalfWidth = bounds.zoneWidth / 2 - taxiHalfWidth * 0.3;
      const isOnTop = Math.abs(taxiBounds.bottom - bounds.top) <= 3;
      const insideLandingZone = Math.abs(taxi.x - bounds.x) <= zoneHalfWidth;
      const speed = Math.hypot(taxi.velocityX, taxi.velocityY);
      if (
        isOnTop
        && insideLandingZone
        && taxi.platformContactId === platform.id
        && taxi.contactLandable
        && speed <= 115
      ) {
        beginLanding(platform, bounds, speed);
        return;
      }
    }
  }

  function getObstaclePosition(obstacle, atTime = time) {
    const position = { x: obstacle.x, y: obstacle.y };
    if (!obstacle.motion) return position;
    const phase = atTime * obstacle.motion.speed * hazardSpeed + obstacle.motion.phase;
    if ((obstacle.motion.pattern || "sine") === "orbit") {
      position.x += Math.cos(phase) * obstacle.motion.amplitudeX;
      position.y += Math.sin(phase) * obstacle.motion.amplitudeY;
    } else {
      position[obstacle.motion.axis] += Math.sin(phase) * obstacle.motion.amplitude;
    }
    return position;
  }

  function getRectObstaclePolygon(obstacle, position) {
    const halfWidth = obstacle.width * worldWidth / 2;
    const halfHeight = obstacle.height * worldHeight / 2;
    const rotation = obstacle.rotation || 0;
    const cosine = Math.cos(rotation);
    const sine = Math.sin(rotation);
    return [
      [-halfWidth, -halfHeight],
      [halfWidth, -halfHeight],
      [halfWidth, halfHeight],
      [-halfWidth, halfHeight],
    ].map(([localX, localY]) => ({
      x: position.x * worldWidth + localX * cosine - localY * sine,
      y: position.y * worldHeight + localX * sine + localY * cosine,
    }));
  }

  function resolveObstacleCollisions(previousX, previousY, previousTime, previousHazardTime) {
    const destinationX = taxi.x;
    const destinationY = taxi.y;
    const travelDistance = Math.hypot(destinationX - previousX, destinationY - previousY);
    const stepDistance = Math.max(taxi.size * 0.1, 3);
    const sweptBounds = {
      left: Math.min(previousX, destinationX) - taxi.size * 0.6,
      right: Math.max(previousX, destinationX) + taxi.size * 0.6,
      top: Math.min(previousY, destinationY) - taxi.size * 0.6,
      bottom: Math.max(previousY, destinationY) + taxi.size * 0.6,
    };
    let firstCollision = null;

    for (const obstacle of obstacles) {
      const isRectObstacle = obstacle.type === "barrier" || obstacle.type === "lightning";
      const obstacleRadius = isRectObstacle ? 0 : obstacle.radius * worldWidth;
      const startPosition = getObstaclePosition(obstacle, previousTime);
      const endPosition = getObstaclePosition(obstacle);
      const rotation = obstacle.rotation || 0;
      const halfWidth = isRectObstacle
        ? Math.abs(Math.cos(rotation)) * obstacle.width * worldWidth / 2
          + Math.abs(Math.sin(rotation)) * obstacle.height * worldHeight / 2
        : obstacleRadius;
      const halfHeight = isRectObstacle
        ? Math.abs(Math.sin(rotation)) * obstacle.width * worldWidth / 2
          + Math.abs(Math.cos(rotation)) * obstacle.height * worldHeight / 2
        : obstacleRadius;
      const obstacleLeft = Math.min(startPosition.x, endPosition.x) * worldWidth - halfWidth;
      const obstacleRight = Math.max(startPosition.x, endPosition.x) * worldWidth + halfWidth;
      const obstacleTop = Math.min(startPosition.y, endPosition.y) * worldHeight - halfHeight;
      const obstacleBottom = Math.max(startPosition.y, endPosition.y) * worldHeight + halfHeight;
      if (
        sweptBounds.right < obstacleLeft
        || sweptBounds.left > obstacleRight
        || sweptBounds.bottom < obstacleTop
        || sweptBounds.top > obstacleBottom
      ) continue;
      const obstacleTravel = Math.hypot(
        (endPosition.x - startPosition.x) * worldWidth,
        (endPosition.y - startPosition.y) * worldHeight,
      );
      const steps = Math.max(1, Math.ceil(Math.max(travelDistance, obstacleTravel) / stepDistance));

      for (let step = 1; step <= steps; step += 1) {
        const progress = step / steps;
        if (firstCollision && progress >= firstCollision.progress) break;
        const stepTime = previousTime + (time - previousTime) * progress;
        const stepHazardTime = previousHazardTime + (hazardTime - previousHazardTime) * progress;
        if (obstacle.type === "lightning" && getLightningPhase(obstacle, stepHazardTime) !== "active") continue;
        const candidateX = previousX + (destinationX - previousX) * progress;
        const candidateY = previousY + (destinationY - previousY) * progress;
        const obstaclePosition = getObstaclePosition(obstacle, stepTime);
        const taxiPolygon = getTaxiCollisionPolygon(candidateX, candidateY, taxi.size, taxi.rotation);
        const taxiBounds = getPolygonBounds(taxiPolygon);
        const obstacleX = obstaclePosition.x * worldWidth;
        const obstacleY = obstaclePosition.y * worldHeight;
        if (
          taxiBounds.right < obstacleX - halfWidth
          || taxiBounds.left > obstacleX + halfWidth
          || taxiBounds.bottom < obstacleY - halfHeight
          || taxiBounds.top > obstacleY + halfHeight
        ) continue;
        const contact = isRectObstacle
          ? getPolygonContact(taxiPolygon, getRectObstaclePolygon(obstacle, obstaclePosition))
          : getCirclePolygonContact(
            taxiPolygon,
            obstacleX,
            obstacleY,
            obstacleRadius,
          );
        if (!contact) continue;

        firstCollision = {
          obstacle,
          candidateX,
          candidateY,
          contact,
          progress,
        };
        break;
      }
    }

    if (!firstCollision) return;
    const { obstacle, candidateX, candidateY, contact } = firstCollision;
    taxi.x = candidateX + contact.normalX * (contact.penetration + 0.5);
    taxi.y = candidateY + contact.normalY * (contact.penetration + 0.5);
    const velocityIntoObstacle = taxi.velocityX * contact.normalX + taxi.velocityY * contact.normalY;
    if (velocityIntoObstacle < 0) {
      taxi.velocityX -= velocityIntoObstacle * contact.normalX;
      taxi.velocityY -= velocityIntoObstacle * contact.normalY;
    }
    taxi.velocityX += contact.normalX * 90;
    taxi.velocityY += contact.normalY * 90;

    if (obstacle.dangerous !== false) {
      applyDamage(contact.normalX, contact.normalY);
    } else {
      setFlightStatus("Obstacle ahead — steer around it", "approach");
    }
  }

  function readMovementInput() {
    const x = Number(directionInputs.right.size > 0) - Number(directionInputs.left.size > 0);
    const y = Number(directionInputs.down.size > 0) - Number(directionInputs.up.size > 0);
    const magnitude = Math.hypot(x, y);
    return magnitude ? { x: x / magnitude, y: y / magnitude } : { x: 0, y: 0 };
  }

  function rotateTaxi(delta) {
    const rotationDelta = Math.atan2(
      Math.sin(taxi.targetRotation - taxi.rotation),
      Math.cos(taxi.targetRotation - taxi.rotation),
    );
    taxi.rotation += rotationDelta * (1 - Math.exp(-7 * delta));
  }

  function updateTaxi(delta, previousTime, previousHazardTime) {
    if (!gameStarted || levelCompleted) return;
    const input = readMovementInput();
    const hasInput = input.x !== 0 || input.y !== 0;
    if (taxi.phase !== "flying") {
      updatePlatformRideHeight();
      taxi.velocityX = 0;
      taxi.velocityY = 0;
      taxi.throttle = taxi.phase === "taking-off" ? 1 : 0;
      if (taxi.phase === "taking-off" && !consumeFuel(fuelConfig.drainRate * delta * 0.35)) return;
      if (gameOver) return;

      if (taxi.phase === "landing") {
        taxi.phaseTime += delta;
        const progress = Math.min(taxi.phaseTime / 0.55, 1);
        taxi.visualOffsetY = -14 * (1 - progress) + Math.sin(progress * Math.PI * 2) * 3 * (1 - progress);
        taxi.targetRotation = 0;
        rotateTaxi(delta);
        if (progress === 1) {
          taxi.phase = "landed";
          taxi.visualOffsetY = 0;
          const platform = getCurrentPlatform(taxi.landedPlatformId);
          const fuelRefilled = refuelAtPlatform(platform);
          const checkpointSaved = activateCheckpoint(platform);
          updateCheckpointSnapshot();
          updateInteractionButton();
          const landingMessage = checkpointSaved
            ? `Checkpoint saved at ${getPlatformName(taxi.landedPlatformId)}`
            : getLandedStatus();
          setFlightStatus(
            fuelRefilled ? `${landingMessage} · Fuel refilled` : landingMessage,
            checkpointSaved ? "checkpoint" : fuelRefilled ? "refuel" : "landed",
          );
        }
      } else if (taxi.phase === "landed") {
        taxi.visualOffsetY = 0;
        if (hasInput) {
          taxi.phase = "taking-off";
          taxi.phaseTime = 0;
          taxi.targetRotation = Math.atan2(input.y, input.x);
          updateInteractionButton();
          setFlightStatus("Taking off…", "takeoff");
          playSoundEffect("takeoff");
        }
      } else if (taxi.phase === "taking-off") {
        taxi.phaseTime += delta;
        const progress = Math.min(taxi.phaseTime / 0.48, 1);
        taxi.visualOffsetY = -30 * Math.sin(progress * Math.PI / 2);
        if (hasInput) taxi.targetRotation = Math.atan2(input.y, input.x);
        rotateTaxi(delta);
        if (progress === 1) {
          taxi.phase = "flying";
          taxi.phaseTime = 0;
          taxi.y -= 30;
          taxi.visualOffsetY = 0;
          taxi.landedPlatformId = null;
          taxi.landedOffsetX = 0;
          taxi.platformContactId = null;
          taxi.contactLandable = false;
          taxi.velocityX = input.x * 90;
          taxi.velocityY = input.y * 90 - 70;
          taxi.targetRotation = Math.atan2(taxi.velocityY, taxi.velocityX);
          setFlightStatus("Back in the sky — find another glowing pad", "flying");
        }
      }
      return;
    }

    taxi.visualOffsetY = 0;
    const acceleration = 760;
    const deceleration = 500;
    const maxSpeed = 340;

    if (hasInput) {
      const differenceX = input.x * maxSpeed - taxi.velocityX;
      const differenceY = input.y * maxSpeed - taxi.velocityY;
      const difference = Math.hypot(differenceX, differenceY);
      const accelerationStep = acceleration * delta;
      const ratio = difference > accelerationStep ? accelerationStep / difference : 1;
      taxi.velocityX += differenceX * ratio;
      taxi.velocityY += differenceY * ratio;
    } else {
      const speed = Math.hypot(taxi.velocityX, taxi.velocityY);
      if (speed > 0) {
        const nextSpeed = Math.max(0, speed - deceleration * delta);
        const ratio = nextSpeed / speed;
        taxi.velocityX *= ratio;
        taxi.velocityY *= ratio;
      }
    }

    const windState = getWindState();
    if (windState) {
      taxi.velocityX += Math.cos(windState.direction) * windState.force * delta;
      taxi.velocityY += Math.sin(windState.direction) * windState.force * delta;
    }
    updateTurbulence(delta);

    const speed = Math.hypot(taxi.velocityX, taxi.velocityY);
    if (speed > maxSpeed) {
      taxi.velocityX = (taxi.velocityX / speed) * maxSpeed;
      taxi.velocityY = (taxi.velocityY / speed) * maxSpeed;
    }

    if (speed > 1 && !consumeFuel(fuelConfig.drainRate * delta * Math.min(speed / maxSpeed, 1))) return;
    const previousX = taxi.x;
    const previousY = taxi.y;
    taxi.x += taxi.velocityX * delta;
    taxi.y += taxi.velocityY * delta;
    resolveObstacleCollisions(previousX, previousY, previousTime, previousHazardTime);
    resolvePlatformCollisions(previousX, previousY);
    clampTaxi();

    const currentSpeed = Math.hypot(taxi.velocityX, taxi.velocityY);
    if (hasInput) {
      taxi.targetRotation = Math.atan2(input.y, input.x);
    } else if (currentSpeed > 8) {
      taxi.targetRotation = Math.atan2(taxi.velocityY, taxi.velocityX);
    }
    rotateTaxi(delta);
    taxi.throttle = Math.max(hasInput ? 0.7 : 0, Math.min(currentSpeed / maxSpeed, 1));
  }

  function spawnExhaust() {
    const directionX = Math.cos(taxi.rotation);
    const directionY = Math.sin(taxi.rotation);
    const lateral = (Math.random() - 0.5) * 52;
    exhaustParticles.push({
      x: taxi.x - directionX * taxi.size * 0.46,
      y: taxi.y - directionY * taxi.size * 0.46 + lateral * 0.12,
      velocityX: taxi.velocityX * 0.12 - directionX * (55 + Math.random() * 45) - directionY * lateral,
      velocityY: taxi.velocityY * 0.12 - directionY * (55 + Math.random() * 45) + directionX * lateral,
      life: 0.62,
      maxLife: 0.62,
      size: 2.5 + Math.random() * 3,
    });
  }

  function updateExhaust(delta) {
    const input = readMovementInput();
    exhaustTimer -= delta;
    const emissionInterval = input.x || input.y ? 0.045 : 0.12;
    while (exhaustTimer <= 0) {
      spawnExhaust();
      exhaustTimer += emissionInterval;
    }

    for (let index = exhaustParticles.length - 1; index >= 0; index -= 1) {
      const particle = exhaustParticles[index];
      particle.life -= delta;
      particle.x += particle.velocityX * delta;
      particle.y += particle.velocityY * delta;
      particle.velocityX *= Math.max(0, 1 - delta * 1.8);
      particle.velocityY *= Math.max(0, 1 - delta * 1.8);
      if (particle.life <= 0) exhaustParticles.splice(index, 1);
    }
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
    setTaxiSize();

    if (!oldWorldWidth || !oldWorldHeight) {
      camera.x = worldWidth / 2;
      camera.y = worldHeight / 2;
      camera.targetX = camera.x;
      camera.targetY = camera.y;
      taxi = {
        x: worldWidth / 2,
        y: worldHeight / 2,
        velocityX: 0,
        velocityY: 0,
        rotation: 0,
        targetRotation: 0,
        throttle: 0,
        size: taxi.size,
        phase: "flying",
        phaseTime: 0,
        visualOffsetY: 0,
        landedPlatformId: null,
        landedOffsetX: 0,
        platformContactId: null,
        contactLandable: false,
      };
    } else {
      camera.targetX *= worldWidth / oldWorldWidth;
      camera.targetY *= worldHeight / oldWorldHeight;
      camera.x *= worldWidth / oldWorldWidth;
      camera.y *= worldHeight / oldWorldHeight;
      taxi.x *= worldWidth / oldWorldWidth;
      taxi.y *= worldHeight / oldWorldHeight;
      taxi.landedOffsetX *= worldWidth / oldWorldWidth;
      if (checkpointSnapshot) checkpointSnapshot.offsetX *= worldWidth / oldWorldWidth;
      taxi.velocityX *= worldWidth / oldWorldWidth;
      taxi.velocityY *= worldHeight / oldWorldHeight;
      clampTaxi();
      clampCamera();
    }
    syncRainDrops();
    draw();
  }

  function drawBackground() {
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, skyTheme.top || "#8bc9e9");
    sky.addColorStop(0.52, skyTheme.middle || "#c8e7f1");
    sky.addColorStop(1, skyTheme.bottom || "#fff0d6");
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);

    const sunX = skyTheme.sunX === undefined ? 0.76 : skyTheme.sunX;
    const sunY = skyTheme.sunY === undefined ? 0.25 : skyTheme.sunY;
    const sunColor = skyTheme.sunColor || "#fff3c9";
    const sunGlowColor = skyTheme.sunGlow || "rgba(255, 246, 209, .78)";
    const sunHaloColor = skyTheme.sunHalo || "rgba(255, 241, 203, .3)";
    const sunGlow = context.createRadialGradient(width * sunX, height * sunY, 4, width * sunX, height * sunY, Math.max(width, height) * 0.46);
    sunGlow.addColorStop(0, sunGlowColor);
    sunGlow.addColorStop(0.2, sunHaloColor);
    sunGlow.addColorStop(1, "rgba(255, 241, 203, 0)");
    context.fillStyle = sunGlow;
    context.fillRect(0, 0, width, height);

    context.save();
    context.globalAlpha = 0.9;
    context.fillStyle = sunColor;
    context.beginPath();
    context.arc(width * sunX, height * sunY, Math.min(width, height) * 0.052, 0, Math.PI * 2);
    context.fill();
    context.restore();

    const haze = context.createLinearGradient(0, height * 0.37, 0, height * 0.8);
    haze.addColorStop(0, skyTheme.hazeClear || "rgba(237, 248, 245, 0)");
    haze.addColorStop(0.7, skyTheme.hazeMid || "rgba(240, 249, 242, .38)");
    haze.addColorStop(1, skyTheme.hazeBottom || "rgba(255, 244, 220, .22)");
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
      drawCloud(context, x, y, cloud.scale, cloud.alpha, skyTheme.cloudColor, skyTheme.cloudHighlight);
      drawCloud(context, x - worldWidth - cloudWidth, y, cloud.scale, cloud.alpha, skyTheme.cloudColor, skyTheme.cloudHighlight);
    }
    context.restore();
  }

  function drawWindZones(cameraX, cameraY) {
    if (!wind || !wind.zones || wind.zones.length === 0) return;

    context.save();
    context.translate(width / 2 - cameraX, height / 2 - cameraY);
    context.lineWidth = 1.5;
    for (const zone of wind.zones) {
      const zoneWidth = zone.width * worldWidth;
      const zoneHeight = zone.height * worldHeight;
      const left = zone.x * worldWidth - zoneWidth / 2;
      const top = zone.y * worldHeight - zoneHeight / 2;
      context.fillStyle = "rgba(176, 218, 234, .055)";
      context.fillRect(left, top, zoneWidth, zoneHeight);
      context.strokeStyle = "rgba(198, 229, 239, .32)";
      context.setLineDash([9, 12]);
      context.strokeRect(left, top, zoneWidth, zoneHeight);
      context.setLineDash([]);
      context.strokeStyle = "rgba(222, 241, 247, .48)";

      const directionX = Math.cos(zone.angle);
      const directionY = Math.sin(zone.angle);
      for (let row = 0; row < 3; row += 1) {
        const startX = left + zoneWidth * (0.25 + row * 0.24);
        const startY = top + zoneHeight * (0.3 + (row % 2) * 0.38);
        const endX = startX + directionX * 24;
        const endY = startY + directionY * 24;
        context.beginPath();
        context.moveTo(startX, startY);
        context.lineTo(endX, endY);
        context.lineTo(endX - Math.cos(zone.angle - 0.55) * 6, endY - Math.sin(zone.angle - 0.55) * 6);
        context.moveTo(endX, endY);
        context.lineTo(endX - Math.cos(zone.angle + 0.55) * 6, endY - Math.sin(zone.angle + 0.55) * 6);
        context.stroke();
      }
    }
    context.restore();
  }

  function drawTurbulenceZones(cameraX, cameraY) {
    if (turbulenceZones.length === 0) return;

    context.save();
    context.translate(width / 2 - cameraX, height / 2 - cameraY);
    for (const zone of turbulenceZones) {
      const zoneWidth = zone.width * worldWidth;
      const zoneHeight = zone.height * worldHeight;
      const left = zone.x * worldWidth - zoneWidth / 2;
      const top = zone.y * worldHeight - zoneHeight / 2;
      context.fillStyle = "rgba(151, 174, 231, .07)";
      context.fillRect(left, top, zoneWidth, zoneHeight);
      context.strokeStyle = "rgba(197, 207, 255, .54)";
      context.lineWidth = 1.5;
      context.setLineDash([4, 7]);
      context.strokeRect(left, top, zoneWidth, zoneHeight);
      context.setLineDash([]);
      context.fillStyle = "rgba(27, 40, 67, .72)";
      context.beginPath();
      context.roundRect(left + 5, top + 5, Math.min(zoneWidth - 10, 112), 15, 6);
      context.fill();
      context.fillStyle = "#e7e8ff";
      context.font = '700 8px "Manrope", "Segoe UI", sans-serif';
      context.textAlign = "left";
      context.textBaseline = "middle";
      context.fillText(`${zone.label.toUpperCase()} TURBULENCE`, left + 10, top + 12.5);

      context.strokeStyle = "rgba(219, 224, 255, .62)";
      context.lineWidth = 1.4;
      const directionX = Math.cos(zone.angle);
      const directionY = Math.sin(zone.angle);
      for (let streak = 0; streak < 4; streak += 1) {
        const progress = (time * 0.19 + streak * 0.27) % 1;
        const x = left + progress * zoneWidth;
        const y = top + zoneHeight * (0.28 + (streak % 2) * 0.42)
          + Math.sin(time * 3 + streak) * 5;
        context.beginPath();
        context.moveTo(x, y);
        context.quadraticCurveTo(
          x + directionX * 11,
          y + directionY * 11 - 7,
          x + directionX * 22,
          y + directionY * 22,
        );
        context.stroke();
      }
    }
    context.restore();
  }

  function drawLightningAtmosphere() {
    if (!rainConfig) return;
    const activeLightning = obstacles.some((obstacle) => (
      obstacle.type === "lightning" && getLightningPhase(obstacle, hazardTime) === "active"
    ));
    if (!activeLightning) return;
    context.save();
    context.fillStyle = "rgba(215, 235, 255, .07)";
    context.fillRect(0, 0, width, height);
    context.restore();
  }

  function syncRainDrops() {
    if (!rainConfig) {
      rainDrops.length = 0;
      return;
    }

    const targetCount = Math.min(
      rainConfig.maxDrops,
      Math.max(50, Math.round(width * height * rainConfig.density)),
    );
    while (rainDrops.length < targetCount) {
      rainDrops.push({
        x: Math.random() * width,
        y: Math.random() * height,
        length: 10 + Math.random() * 12,
        speed: rainConfig.speed * (0.78 + Math.random() * 0.44),
      });
    }
    rainDrops.length = targetCount;
  }

  function updateRain(delta) {
    if (!rainConfig) return;
    for (const drop of rainDrops) {
      drop.x += rainConfig.drift * delta;
      drop.y += drop.speed * delta;
      if (drop.y > height + drop.length) {
        drop.y = -drop.length;
        drop.x = Math.random() * width;
      }
      if (drop.x < -24) drop.x = width + 24;
    }
  }

  function drawRain() {
    if (!rainConfig || rainDrops.length === 0) return;
    context.save();
    context.globalAlpha = rainConfig.opacity;
    context.strokeStyle = rainConfig.color;
    context.lineWidth = 1;
    context.lineCap = "round";
    context.beginPath();
    for (const drop of rainDrops) {
      context.moveTo(drop.x, drop.y);
      context.lineTo(drop.x + rainConfig.drift * 0.035, drop.y + drop.length);
    }
    context.stroke();
    context.restore();
  }

  function drawHighwayLanes(cameraX, cameraY) {
    if (!skyTheme.highwayLanes) return;
    context.save();
    context.translate(width / 2 - cameraX * 0.18, height / 2 - cameraY * 0.18);
    context.strokeStyle = skyTheme.laneColor || "rgba(255, 242, 226, .22)";
    context.lineWidth = 1.5;
    context.setLineDash([16, 20]);
    for (let lane = 0; lane < 3; lane += 1) {
      const laneY = worldHeight * (0.32 + lane * 0.035);
      context.beginPath();
      context.moveTo(-worldWidth * 0.12, laneY + 24);
      context.bezierCurveTo(
        worldWidth * 0.28,
        laneY - 15,
        worldWidth * 0.69,
        laneY + 39,
        worldWidth * 1.12,
        laneY - 2,
      );
      context.stroke();
    }
    context.restore();
  }

  function drawIslands(cameraX, cameraY) {
    for (const island of ISLANDS) {
      drawIsland(context, island, worldWidth, worldHeight, width, height, time, cameraX, cameraY);
    }
  }

  function drawPlatforms(cameraX, cameraY) {
    for (const platform of platforms) {
      const bounds = getPlatformBounds(platform, worldWidth, worldHeight, time);
      drawPlatform(
        context,
        platform,
        bounds,
        width,
        height,
        time,
        cameraX,
        cameraY,
        taxi.landedPlatformId === platform.id,
        checkpointPlatformId === platform.id,
      );
    }
  }

  function drawObstacles(cameraX, cameraY) {
    context.save();
    context.translate(width / 2 - cameraX, height / 2 - cameraY);
    for (const obstacle of obstacles) {
      const position = getObstaclePosition(obstacle);
      context.save();
      context.translate(position.x * worldWidth, position.y * worldHeight);
      drawObstacle(context, obstacle, worldWidth, worldHeight, time, hazardTime);
      context.restore();
    }
    context.restore();
  }

  function updateCollisionEffects(delta) {
    if (invulnerabilityTime > 0) {
      invulnerabilityTime = Math.max(0, invulnerabilityTime - delta);
      if (invulnerabilityTime === 0) updateHealthDisplay();
    }
    if (!collisionAnimation) return;
    collisionAnimation.elapsed += delta;
    if (collisionAnimation.elapsed >= COLLISION_ANIMATION_DURATION) collisionAnimation = null;
  }

  function updateRewardAnimations(delta) {
    for (let index = rewardAnimations.length - 1; index >= 0; index -= 1) {
      rewardAnimations[index].elapsed += delta;
      if (rewardAnimations[index].elapsed >= 1.15) rewardAnimations.splice(index, 1);
    }
  }

  function drawRewardAnimations(cameraX, cameraY) {
    if (!rewardAnimations.length) return;
    context.save();
    context.translate(width / 2 - cameraX, height / 2 - cameraY);
    context.textAlign = "center";
    context.font = `700 ${Math.max(14, taxi.size * 0.22)}px Manrope, "Segoe UI", sans-serif`;
    context.lineWidth = 3;
    context.lineJoin = "round";
    context.shadowBlur = 12;

    for (const reward of rewardAnimations) {
      const progress = reward.elapsed / 1.15;
      const amount = `${reward.scoreChange > 0 ? "+" : "-"}${Math.abs(reward.scoreChange)}`;
      context.globalAlpha = 1 - progress;
      context.strokeStyle = "rgba(42, 75, 91, .72)";
      context.fillStyle = reward.scoreChange > 0 ? "#fff0ae" : "#ff9d8c";
      context.shadowColor = context.fillStyle;
      context.strokeText(`${amount} ${reward.label}`, reward.x, reward.y - 20 - progress * 34);
      context.fillText(`${amount} ${reward.label}`, reward.x, reward.y - 20 - progress * 34);
    }

    context.restore();
  }

  function drawCollisionAnimation(cameraX, cameraY) {
    if (!motionEnabled || !collisionAnimation) return;
    const progress = collisionAnimation.elapsed / COLLISION_ANIMATION_DURATION;
    const alpha = 1 - progress;
    const radius = 8 + progress * 28;

    context.save();
    context.translate(
      width / 2 + collisionAnimation.x - cameraX,
      height / 2 + collisionAnimation.y - cameraY,
    );
    context.rotate(Math.atan2(collisionAnimation.normalY, collisionAnimation.normalX));
    context.globalAlpha = alpha;
    context.strokeStyle = "#ff886e";
    context.lineWidth = 2.5;
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = "#ffe5a0";
    context.lineWidth = 2;
    for (let ray = 0; ray < 8; ray += 1) {
      const angle = (Math.PI * 2 * ray) / 8;
      const innerRadius = radius * 0.62;
      const outerRadius = radius + (ray % 2 === 0 ? 11 : 6);
      context.beginPath();
      context.moveTo(Math.cos(angle) * innerRadius, Math.sin(angle) * innerRadius);
      context.lineTo(Math.cos(angle) * outerRadius, Math.sin(angle) * outerRadius);
      context.stroke();
    }
    context.restore();
  }

  function drawFlightDisturbance(cameraX, cameraY) {
    if (!activeDisturbance) return;
    const progress = activeDisturbance.elapsed / activeDisturbance.zone.duration;
    context.save();
    context.translate(width / 2 + taxi.x - cameraX, height / 2 + taxi.y - cameraY);
    context.rotate(activeDisturbance.zone.angle + Math.sin(time * 16) * 0.18);
    context.globalAlpha = (1 - progress) * 0.62;
    context.strokeStyle = "#d9ddff";
    context.lineWidth = 2;
    for (let ring = 0; ring < 3; ring += 1) {
      const radius = taxi.size * (0.48 + ring * 0.16) + Math.sin(time * 18 + ring) * 3;
      context.beginPath();
      context.ellipse(0, 0, radius, radius * 0.42, 0, -0.5 + ring * 0.4, 1.8 + ring * 0.4);
      context.stroke();
    }
    context.restore();
  }

  function draw() {
    if (!width || !height) return;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, width, height);
    drawBackground();
    drawLightningAtmosphere();

    const ambientX = motionEnabled ? Math.sin(time * 0.11) * 12 : 0;
    const ambientY = motionEnabled ? Math.cos(time * 0.13) * 6 : 0;
    const cameraX = camera.x + ambientX;
    const cameraY = camera.y + ambientY;

    drawMountains(context, width, height, cameraX, cameraY, skyTheme);
    drawHighwayLanes(cameraX, cameraY);
    drawWindZones(cameraX, cameraY);
    drawCloudLayer(0.2, cameraX, cameraY);
    drawCloudLayer(0.24, cameraX, cameraY);
    drawIslands(cameraX, cameraY);
    drawCloudLayer(0.43, cameraX, cameraY);
    drawCloudLayer(0.7, cameraX, cameraY);
    drawCloudLayer(0.78, cameraX, cameraY);
    drawTurbulenceZones(cameraX, cameraY);
    drawObstacles(cameraX, cameraY);
    drawPlatforms(cameraX, cameraY);
    drawPassengers(cameraX, cameraY);
    drawExhaust(context, exhaustParticles, cameraX, cameraY, width, height);
    drawTaxi(context, taxi, time, cameraX, cameraY, width, height, invulnerabilityTime, motionEnabled);
    drawFlightDisturbance(cameraX, cameraY);
    drawCollisionAnimation(cameraX, cameraY);
    drawRewardAnimations(cameraX, cameraY);
    drawRain();
  }

  function animate(timestamp) {
    const delta = lastFrameTime ? Math.min((timestamp - lastFrameTime) / 1000, 0.05) : 0;
    lastFrameTime = timestamp;
    const previousTime = time;
    const previousHazardTime = hazardTime;
    hazardTime += delta;
    if (motionEnabled) {
      time += delta;
      updateRain(delta);
    }

    updateWindIndicator();
    updateMissionClock(delta);
    updateLightningWarning();
    updateCollisionEffects(delta);
    updateRewardAnimations(delta);
    if (gameStarted) updateTaxi(delta, previousTime, previousHazardTime);
    updatePassengerAnimation(delta);
    if (gameStarted || levelCompleted || gameOver) updateExhaust(delta);
    engineAudioElapsed += delta;
    if (engineAudioElapsed >= 0.08) {
      const engineActive = gameStarted && (taxi.phase === "flying" || taxi.phase === "taking-off");
      const flightSpeed = Math.hypot(taxi.velocityX, taxi.velocityY);
      const engineIntensity = engineActive
        ? Math.max(0.16, Math.min(1, flightSpeed / 340 + taxi.throttle * 0.28))
        : 0;
      setTaxiEngineIntensity(engineIntensity);
      engineAudioElapsed = 0;
    }
    camera.targetX = taxi.x + taxi.velocityX * 0.12;
    camera.targetY = taxi.y + taxi.velocityY * 0.12;
    clampCamera();

    const easing = 1 - Math.exp(-5 * delta);
    camera.x += (camera.targetX - camera.x) * easing;
    camera.y += (camera.targetY - camera.y) * easing;
    draw();
    animationId = window.requestAnimationFrame(animate);
  }

  function handleTouchDown(event) {
    const button = event.currentTarget;
    const direction = button.dataset.direction;
    if (!directionInputs[direction]) return;
    event.preventDefault();
    if (!gameStarted || levelCompleted) return;
    button.setPointerCapture(event.pointerId);
    directionInputs[direction].add(`touch-${event.pointerId}`);
    button.classList.add("is-pressed");
  }

  function handleTouchUp(event) {
    const button = event.currentTarget;
    const direction = button.dataset.direction;
    if (!directionInputs[direction]) return;
    directionInputs[direction].delete(`touch-${event.pointerId}`);
    if (![...directionInputs[direction]].some((source) => source.startsWith("touch-"))) {
      button.classList.remove("is-pressed");
    }
  }

  function handleKeyDown(event) {
    const key = event.key.toLowerCase();
    if (key === "e") {
      event.preventDefault();
      if (!event.repeat) handlePassengerAction();
      return;
    }
    const direction = KEY_DIRECTIONS[key];
    if (!direction) return;
    event.preventDefault();
    if (!gameStarted || levelCompleted) return;
    directionInputs[direction].add(`keyboard-${key}`);
  }

  function handleKeyUp(event) {
    const key = event.key.toLowerCase();
    const direction = KEY_DIRECTIONS[key];
    if (direction) directionInputs[direction].delete(`keyboard-${key}`);
  }

  function handleWindowBlur() {
    for (const direction of Object.values(directionInputs)) {
      for (const source of direction) {
        if (source.startsWith("keyboard-")) direction.delete(source);
      }
    }
  }

  function handleMotionChange(event) {
    motionEnabled = !event.matches;
    if (!motionEnabled) {
      time = 0;
      draw();
    }
  }

  for (const button of touchButtons) {
    button.addEventListener("pointerdown", handleTouchDown);
    button.addEventListener("pointerup", handleTouchUp);
    button.addEventListener("pointercancel", handleTouchUp);
    button.addEventListener("lostpointercapture", handleTouchUp);
  }
  pickupButton.addEventListener("click", handlePassengerAction);
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", handleWindowBlur);
  window.addEventListener("resize", resize);
  motionPreference.addEventListener("change", handleMotionChange);
  resize();
  animationId = window.requestAnimationFrame(animate);

  return {
    start() {
      if (gameOver || levelCompleted) return;
      gameStarted = true;
      setFlightStatus("Fly to the glowing start pad and land gently", "flying");
    },
    retryFromCheckpoint() {
      return retryFromCheckpoint();
    },
    destroy() {
      window.cancelAnimationFrame(animationId);
      for (const button of touchButtons) {
        button.removeEventListener("pointerdown", handleTouchDown);
        button.removeEventListener("pointerup", handleTouchUp);
        button.removeEventListener("pointercancel", handleTouchUp);
        button.removeEventListener("lostpointercapture", handleTouchUp);
      }
      pickupButton.removeEventListener("click", handlePassengerAction);
      setTaxiEngineIntensity(0);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("resize", resize);
      motionPreference.removeEventListener("change", handleMotionChange);
    },
  };
}
