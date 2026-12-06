import { createEnvironment } from "./environment.js";

const canvas = document.querySelector(".environment-canvas");
const touchControls = document.querySelector(".touch-controls");

if (!(canvas instanceof HTMLCanvasElement) || !(touchControls instanceof HTMLElement)) {
  throw new Error("Sky Taxi could not initialize its environment preview.");
}

const environment = createEnvironment(
  canvas,
  window.matchMedia("(prefers-reduced-motion: reduce)"),
  touchControls,
);

window.addEventListener("pagehide", () => environment.destroy(), { once: true });
