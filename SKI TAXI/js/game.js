import { createEnvironment } from "./environment.js";

const canvas = document.querySelector(".environment-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("Sky Taxi could not initialize its environment preview.");
}

const environment = createEnvironment(
  canvas,
  window.matchMedia("(prefers-reduced-motion: reduce)"),
);

window.addEventListener("pagehide", () => environment.destroy(), { once: true });
