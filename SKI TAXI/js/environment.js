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

function drawPlatform(context, platform, bounds, viewportWidth, viewportHeight, time, cameraX, cameraY, landed) {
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

  const zone = context.createLinearGradient(0, -4, 0, 8);
  zone.addColorStop(0, `rgba(222, 255, 227, ${0.72 + pulse * 0.2})`);
  zone.addColorStop(1, `rgba(99, 194, 154, ${0.22 + pulse * 0.15})`);
  context.beginPath();
  context.fillStyle = zone;
  context.roundRect(-zoneWidth / 2, -3, zoneWidth, 9, 5);
  context.fill();
  context.strokeStyle = `rgba(247, 255, 233, ${0.78 + pulse * 0.2})`;
  context.lineWidth = 1.5;
  context.setLineDash([5, 4]);
  context.beginPath();
  context.roundRect(-zoneWidth / 2 + 3, -2, zoneWidth - 6, 7, 4);
  context.stroke();
  context.setLineDash([]);
  context.fillStyle = "#f7ffe2";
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
  context.restore();
}

function getPlatformBounds(platform, worldWidth, worldHeight, time) {
  const width = platform.width * worldWidth;
  return {
    x: platform.x * worldWidth,
    top: platform.y * worldHeight + Math.sin(time * 1.1 + platform.phase) * 3,
    width,
    height: 24,
    zoneWidth: width * platform.zoneRatio,
  };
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

function drawTaxi(context, taxi, time, cameraX, cameraY, width, height) {
  const bob = taxi.phase === "landed" ? 0 : Math.sin(time * 4.2) * 2.2;
  const scale = taxi.size / 120;
  const screenX = width / 2 + taxi.x - cameraX;
  const screenY = height / 2 + taxi.y - cameraY + bob + taxi.visualOffsetY;
  const enginePulse = 0.58 + Math.sin(time * 17) * 0.16 + taxi.throttle * 0.24;

  context.save();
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

function drawObstacle(context, obstacle, radius) {
  context.save();
  if (obstacle.type === "cloud") {
    drawCloud(context, 0, 0, radius / 48, 0.9);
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

  context.strokeStyle = "rgba(224, 153, 99, .82)";
  context.lineWidth = 1.5;
  context.setLineDash([3, 4]);
  context.beginPath();
  context.arc(0, 0, radius + 5, 0, Math.PI * 2);
  context.stroke();
  context.setLineDash([]);
  context.fillStyle = "#fff5d8";
  context.beginPath();
  context.moveTo(0, -radius - 15);
  context.lineTo(-7, -radius - 3);
  context.lineTo(7, -radius - 3);
  context.closePath();
  context.fill();
  context.fillStyle = "#b77e39";
  context.font = "700 9px sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("!", 0, -radius - 7);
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
  ) {
    throw new Error("Sky Taxi could not initialize its game controls and completion screen.");
  }
  if (level.obstacles !== undefined && !Array.isArray(level.obstacles)) {
    throw new Error(`Sky Taxi level "${level.title}" has an invalid obstacle list.`);
  }
  const platforms = level.platforms;
  const obstacles = level.obstacles || [];
  const missionText = missionIndicator.querySelector("[data-mission-text]");
  const progressBar = missionIndicator.querySelector("[data-level-progress]");
  const actionLabel = pickupButton.querySelector("[data-action-label]");
  const completionTitle = completionOverlay.querySelector("[data-completion-title]");
  const completionReward = completionOverlay.querySelector("[data-completion-reward]");
  if (
    !(missionText instanceof HTMLElement)
    || !(progressBar instanceof HTMLElement)
    || !(actionLabel instanceof HTMLElement)
    || !(completionTitle instanceof HTMLElement)
    || !(completionReward instanceof HTMLElement)
  ) {
    throw new Error("Sky Taxi could not initialize its mission and completion labels.");
  }
  for (const platform of platforms) {
    if (!platform.passenger) continue;
    if (!platform.passenger.destination || !platforms.some((target) => target.id === platform.passenger.destination)) {
      throw new Error(`Sky Taxi passenger at "${platform.id}" has no valid destination.`);
    }
    if (platform.passenger.destination === platform.id) {
      throw new Error(`Sky Taxi passenger at "${platform.id}" cannot have the same pickup and destination.`);
    }
  }
  for (const obstacle of obstacles) {
    if (
      !Number.isFinite(obstacle.x)
      || !Number.isFinite(obstacle.y)
      || !Number.isFinite(obstacle.radius)
      || obstacle.radius <= 0
      || !["cloud", "rock", "balloon"].includes(obstacle.type)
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
  let lastFrameTime = 0;
  let animationId = 0;
  let motionEnabled = !motionPreference.matches;
  let exhaustTimer = 0;
  let gameStarted = !tutorialRequired;
  let levelCompleted = false;
  let aboardCount = 0;
  let deliveredCount = 0;
  let score = 0;
  let passengerAnimation = null;
  let pickupAudioContext = null;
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
    platformContactId: null,
    contactLandable: false,
  };
  const exhaustParticles = [];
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

  function setFlightStatus(message, state) {
    if (flightStatus.textContent !== message) {
      flightStatus.textContent = message;
    }
    flightStatus.parentElement.dataset.state = state;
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

  function updateMissionIndicator() {
    const complete = deliveredCount === passengers.length;
    missionText.textContent = complete
      ? "Mission complete!"
      : `${deliveredCount} / ${passengers.length} delivered`;
    missionIndicator.dataset.state = complete ? "complete" : "active";
    progressBar.style.width = `${(deliveredCount / passengers.length) * 100}%`;
  }

  function completeLevel() {
    levelCompleted = true;
    gameStarted = false;
    completionTitle.textContent = `${level.title} complete!`;
    completionReward.textContent = `+${score} points`;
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

  function playPassengerSound(frequency) {
    if (!window.AudioContext) return;
    try {
      if (localStorage.getItem("sky-taxi.sound") === "false") return;
      if (!pickupAudioContext) pickupAudioContext = new window.AudioContext();
      if (pickupAudioContext.state !== "running") {
        pickupAudioContext.resume().catch((error) => {
          console.error("Sky Taxi could not resume its pickup sound.", error);
        });
      }

      const oscillator = pickupAudioContext.createOscillator();
      const gain = pickupAudioContext.createGain();
      const now = pickupAudioContext.currentTime;
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, now);
      oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.5, now + 0.12);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.11, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      oscillator.connect(gain);
      gain.connect(pickupAudioContext.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.31);
    } catch (error) {
      console.error("Sky Taxi could not play its passenger sound.", error);
    }
  }

  function collectPassenger() {
    if (taxi.phase !== "landed") return;
    const passenger = getWaitingPassenger(taxi.landedPlatformId);
    if (!passenger) return;
    const position = getPassengerPosition(passenger);
    if (!position) return;

    passenger.status = "aboard";
    aboardCount += 1;
    passengerAnimation = {
      kind: "pickup",
      fromX: position.x,
      fromY: position.y,
      elapsed: 0,
    };
    updatePassengerHud();
    updateInteractionButton();
    setFlightStatus(`Passenger aboard — follow the ${getPlatformName(passenger.destinationPlatformId)} marker`, "pickup");
    playPassengerSound(660);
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
    score += DELIVERY_REWARD;
    passengerAnimation = {
      kind: "delivery",
      fromX: taxi.x,
      fromY: taxi.y,
      toX: position.x,
      toY: position.y,
      elapsed: 0,
    };
    updatePassengerHud();
    updateMissionIndicator();
    updateInteractionButton();
    const message = deliveredCount === passengers.length
      ? `Mission complete! +${DELIVERY_REWARD} points`
      : `Delivered! +${DELIVERY_REWARD} points · ${deliveredCount}/${passengers.length}`;
    setFlightStatus(message, "delivery");
    playPassengerSound(880);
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
    taxi.y = bounds.top - taxi.size * 0.3;
  }

  function beginLanding(platform, bounds) {
    taxi.phase = "landing";
    taxi.phaseTime = 0;
    taxi.landedPlatformId = platform.id;
    taxi.platformContactId = null;
    taxi.contactLandable = false;
    taxi.y = bounds.top - taxi.size * 0.3;
    taxi.velocityX = 0;
    taxi.velocityY = 0;
    taxi.targetRotation = 0;
    updateInteractionButton();
    setFlightStatus("Landing gently…", "landing");
  }

  function resolvePlatformCollisions(previousX, previousY) {
    if (taxi.phase !== "flying") return;

    const halfWidth = taxi.size * 0.47;
    const halfHeight = taxi.size * 0.3;
    const previousLeft = previousX - halfWidth;
    const previousRight = previousX + halfWidth;
    const previousTop = previousY - halfHeight;
    const previousBottom = previousY + halfHeight;
    const taxiLeft = taxi.x - halfWidth;
    const taxiRight = taxi.x + halfWidth;
    const taxiTop = taxi.y - halfHeight;
    const taxiBottom = taxi.y + halfHeight;

    if (taxi.platformContactId) {
      const contactPlatform = getCurrentPlatform(taxi.platformContactId);
      const contactBounds = contactPlatform
        ? getPlatformBounds(contactPlatform, worldWidth, worldHeight, time)
        : null;
      const stillOnPlatform = contactBounds
        && Math.abs(taxiBottom - contactBounds.top) <= 4
        && taxiRight > contactBounds.x - contactBounds.width / 2
        && taxiLeft < contactBounds.x + contactBounds.width / 2;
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
      const horizontalOverlap = taxiRight > platformLeft && taxiLeft < platformRight;
      const verticalOverlap = taxiBottom > bounds.top && taxiTop < platformBottom;

      const crossingTop = previousBottom <= bounds.top + 2
        && taxiBottom >= bounds.top
        && taxi.velocityY >= 0
        && horizontalOverlap;
      if (crossingTop) {
        const zoneHalfWidth = bounds.zoneWidth / 2 - halfWidth * 0.3;
        const insideLandingZone = Math.abs(taxi.x - bounds.x) <= zoneHalfWidth;
        const impactSpeed = Math.hypot(taxi.velocityX, taxi.velocityY);
        const newContact = taxi.platformContactId !== platform.id;
        if (newContact) {
          taxi.platformContactId = platform.id;
          taxi.contactLandable = impactSpeed <= 140 && Math.abs(taxi.velocityY) <= 120;
        }
        taxi.y = bounds.top - halfHeight;
        taxi.velocityY = 0;
        if (insideLandingZone && taxi.contactLandable && impactSpeed <= 140) {
          beginLanding(platform, bounds);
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

      const crossingUnderside = previousTop >= platformBottom
        && taxiTop <= platformBottom
        && taxi.velocityY < 0
        && horizontalOverlap;
      if (crossingUnderside) {
        taxi.y = platformBottom + halfHeight;
        taxi.velocityY = 0;
        return;
      }

      if (verticalOverlap && previousRight <= platformLeft && taxiRight >= platformLeft) {
        taxi.x = platformLeft - halfWidth;
        taxi.velocityX = 0;
        return;
      }
      if (verticalOverlap && previousLeft >= platformRight && taxiLeft <= platformRight) {
        taxi.x = platformRight + halfWidth;
        taxi.velocityX = 0;
        return;
      }

      if (!horizontalOverlap || !verticalOverlap) continue;

      const overlapX = Math.min(taxiRight - platformLeft, platformRight - taxiLeft);
      const overlapY = Math.min(taxiBottom - bounds.top, platformBottom - taxiTop);
      if (overlapX < overlapY) {
        taxi.x += taxi.x < bounds.x ? -overlapX : overlapX;
        taxi.velocityX = 0;
      } else if (taxi.y < bounds.top) {
        taxi.y = bounds.top - halfHeight;
        taxi.velocityY = 0;
      } else {
        taxi.y = platformBottom + halfHeight;
        taxi.velocityY = 0;
      }
      return;
    }

    for (const platform of platforms) {
      const bounds = getPlatformBounds(platform, worldWidth, worldHeight, time);
      const zoneHalfWidth = bounds.zoneWidth / 2 - halfWidth * 0.3;
      const isOnTop = Math.abs(taxi.y + halfHeight - bounds.top) <= 3;
      const insideLandingZone = Math.abs(taxi.x - bounds.x) <= zoneHalfWidth;
      const speed = Math.hypot(taxi.velocityX, taxi.velocityY);
      if (
        isOnTop
        && insideLandingZone
        && taxi.platformContactId === platform.id
        && taxi.contactLandable
        && speed <= 115
      ) {
        beginLanding(platform, bounds);
        return;
      }
    }
  }

  function resolveObstacleCollisions() {
    const taxiRadius = taxi.size * 0.32;
    for (const obstacle of obstacles) {
      const obstacleX = obstacle.x * worldWidth;
      const obstacleY = obstacle.y * worldHeight;
      const combinedRadius = obstacle.radius * worldWidth + taxiRadius;
      const offsetX = taxi.x - obstacleX;
      const offsetY = taxi.y - obstacleY;
      const distance = Math.hypot(offsetX, offsetY);
      if (distance >= combinedRadius) continue;

      const normalX = distance > 0 ? offsetX / distance : 1;
      const normalY = distance > 0 ? offsetY / distance : 0;
      taxi.x = obstacleX + normalX * combinedRadius;
      taxi.y = obstacleY + normalY * combinedRadius;
      const velocityIntoObstacle = taxi.velocityX * normalX + taxi.velocityY * normalY;
      if (velocityIntoObstacle < 0) {
        taxi.velocityX -= velocityIntoObstacle * normalX;
        taxi.velocityY -= velocityIntoObstacle * normalY;
      }
      setFlightStatus("Obstacle ahead — steer around it", "approach");
    }
  }

  function readMovementInput() {
    const x = Number(directionInputs.right.size > 0) - Number(directionInputs.left.size > 0);
    const y = Number(directionInputs.down.size > 0) - Number(directionInputs.up.size > 0);
    const magnitude = Math.hypot(x, y);
    return magnitude ? { x: x / magnitude, y: y / magnitude } : { x: 0, y: 0 };
  }

  function approach(value, target, amount) {
    if (value < target) return Math.min(value + amount, target);
    return Math.max(value - amount, target);
  }

  function rotateTaxi(delta) {
    const rotationDelta = Math.atan2(
      Math.sin(taxi.targetRotation - taxi.rotation),
      Math.cos(taxi.targetRotation - taxi.rotation),
    );
    taxi.rotation += rotationDelta * (1 - Math.exp(-7 * delta));
  }

  function updateTaxi(delta) {
    if (!gameStarted || levelCompleted) return;
    const input = readMovementInput();
    const hasInput = input.x !== 0 || input.y !== 0;
    if (taxi.phase !== "flying") {
      updatePlatformRideHeight();
      taxi.velocityX = 0;
      taxi.velocityY = 0;
      taxi.throttle = taxi.phase === "taking-off" ? 1 : 0;

      if (taxi.phase === "landing") {
        taxi.phaseTime += delta;
        const progress = Math.min(taxi.phaseTime / 0.55, 1);
        taxi.visualOffsetY = -14 * (1 - progress) + Math.sin(progress * Math.PI * 2) * 3 * (1 - progress);
        taxi.targetRotation = 0;
        rotateTaxi(delta);
        if (progress === 1) {
          taxi.phase = "landed";
          taxi.visualOffsetY = 0;
          updateInteractionButton();
          setFlightStatus(getLandedStatus(), "landed");
        }
      } else if (taxi.phase === "landed") {
        taxi.visualOffsetY = 0;
        if (hasInput) {
          taxi.phase = "taking-off";
          taxi.phaseTime = 0;
          taxi.targetRotation = Math.atan2(input.y, input.x);
          updateInteractionButton();
          setFlightStatus("Taking off…", "takeoff");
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
    const acceleration = 680;
    const deceleration = 410;
    const maxSpeed = 340;

    if (hasInput) {
      taxi.velocityX = approach(taxi.velocityX, input.x * maxSpeed, acceleration * delta);
      taxi.velocityY = approach(taxi.velocityY, input.y * maxSpeed, acceleration * delta);
    } else {
      const speed = Math.hypot(taxi.velocityX, taxi.velocityY);
      if (speed > 0) {
        const nextSpeed = Math.max(0, speed - deceleration * delta);
        const ratio = nextSpeed / speed;
        taxi.velocityX *= ratio;
        taxi.velocityY *= ratio;
      }
    }

    const speed = Math.hypot(taxi.velocityX, taxi.velocityY);
    if (speed > maxSpeed) {
      taxi.velocityX = (taxi.velocityX / speed) * maxSpeed;
      taxi.velocityY = (taxi.velocityY / speed) * maxSpeed;
    }

    const previousX = taxi.x;
    const previousY = taxi.y;
    taxi.x += taxi.velocityX * delta;
    taxi.y += taxi.velocityY * delta;
    resolveObstacleCollisions();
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
      taxi.velocityX *= worldWidth / oldWorldWidth;
      taxi.velocityY *= worldHeight / oldWorldHeight;
      clampTaxi();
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
      );
    }
  }

  function drawObstacles(cameraX, cameraY) {
    context.save();
    context.translate(width / 2 - cameraX, height / 2 - cameraY);
    for (const obstacle of obstacles) {
      context.save();
      context.translate(obstacle.x * worldWidth, obstacle.y * worldHeight);
      drawObstacle(context, obstacle, obstacle.radius * worldWidth);
      context.restore();
    }
    context.restore();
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
    drawCloudLayer(0.43, cameraX, cameraY);
    drawCloudLayer(0.7, cameraX, cameraY);
    drawCloudLayer(0.78, cameraX, cameraY);
    drawObstacles(cameraX, cameraY);
    drawPlatforms(cameraX, cameraY);
    drawPassengers(cameraX, cameraY);
    drawExhaust(context, exhaustParticles, cameraX, cameraY, width, height);
    drawTaxi(context, taxi, time, cameraX, cameraY, width, height);
  }

  function animate(timestamp) {
    const delta = lastFrameTime ? Math.min((timestamp - lastFrameTime) / 1000, 0.05) : 0;
    lastFrameTime = timestamp;
    if (motionEnabled) time += delta;

    if (gameStarted) updateTaxi(delta);
    updatePassengerAnimation(delta);
    if (gameStarted || levelCompleted) updateExhaust(delta);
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
      gameStarted = true;
      setFlightStatus("Fly to the glowing start pad and land gently", "flying");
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
      if (pickupAudioContext && pickupAudioContext.state !== "closed") {
        pickupAudioContext.close();
      }
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("resize", resize);
      motionPreference.removeEventListener("change", handleMotionChange);
    },
  };
}
