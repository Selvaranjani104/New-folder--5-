const CLOUDS = [
  { x: 0.13, y: 0.19, scale: 0.92, speed: 0.006, alpha: 0.3 },
  { x: 0.72, y: 0.29, scale: 1.25, speed: 0.009, alpha: 0.32 },
  { x: 0.39, y: 0.12, scale: 0.68, speed: 0.004, alpha: 0.26 },
  { x: 0.91, y: 0.55, scale: 0.9, speed: 0.007, alpha: 0.23 },
  { x: 0.24, y: 0.69, scale: 1.32, speed: 0.005, alpha: 0.3 },
];

function drawCloud(context, x, y, scale, alpha) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.globalAlpha = alpha;
  context.fillStyle = "#ffffff";
  context.beginPath();
  context.ellipse(0, 10, 48, 15, 0, 0, Math.PI * 2);
  context.ellipse(-22, 3, 25, 19, 0, 0, Math.PI * 2);
  context.ellipse(4, -7, 31, 28, 0, 0, Math.PI * 2);
  context.ellipse(30, 5, 23, 18, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

export function createSky(canvas, motionPreference) {
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Sky Taxi needs a Canvas 2D context to draw its sky.");
  }

  let width = 0;
  let height = 0;
  let frame = 0;
  let animationId = 0;
  let isMoving = !motionPreference.matches;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    if (!isMoving) draw();
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    for (const cloud of CLOUDS) {
      const drift = isMoving ? Math.sin(frame * cloud.speed) * 15 : 0;
      drawCloud(
        context,
        cloud.x * width + drift,
        cloud.y * height,
        cloud.scale * Math.max(0.75, Math.min(width / 1100, 1.15)),
        cloud.alpha,
      );
    }
  }

  function animate() {
    if (!isMoving) return;
    frame += 1;
    draw();
    animationId = window.requestAnimationFrame(animate);
  }

  function setMotionEnabled(enabled) {
    isMoving = enabled;
    window.cancelAnimationFrame(animationId);
    if (isMoving) animate();
    else draw();
  }

  const handlePreferenceChange = (event) => setMotionEnabled(!event.matches);
  motionPreference.addEventListener("change", handlePreferenceChange);
  window.addEventListener("resize", resize);
  resize();
  if (isMoving) animate();

  return {
    setMotionEnabled,
    destroy() {
      window.cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
      motionPreference.removeEventListener("change", handlePreferenceChange);
    },
  };
}
