import { createEnvironment } from "./environment.js";
import { LEVELS } from "./levels.js";

const canvas = document.querySelector(".environment-canvas");
const touchControls = document.querySelector(".touch-controls");
const levelNumber = document.querySelector("[data-level-number]");
const levelTitle = document.querySelector("[data-level-title]");
const flightStatus = document.querySelector("[data-flight-status]");
const passengerCount = document.querySelector("[data-passenger-count]");
const deliveryCount = document.querySelector("[data-delivery-count]");
const score = document.querySelector("[data-score]");
const missionIndicator = document.querySelector("[data-mission-indicator]");
const pickupButton = document.querySelector("[data-pickup]");

if (
  !(canvas instanceof HTMLCanvasElement)
  || !(touchControls instanceof HTMLElement)
  || !(levelNumber instanceof HTMLElement)
  || !(levelTitle instanceof HTMLElement)
  || !(flightStatus instanceof HTMLElement)
  || !(passengerCount instanceof HTMLElement)
  || !(deliveryCount instanceof HTMLElement)
  || !(score instanceof HTMLElement)
  || !(missionIndicator instanceof HTMLElement)
  || !(pickupButton instanceof HTMLButtonElement)
) {
  throw new Error("Sky Taxi could not initialize its environment preview.");
}

const requestedLevelId = Number(new URLSearchParams(window.location.search).get("level") || 1);
const level = LEVELS.find((candidate) => candidate.id === requestedLevelId);
if (!level) {
  throw new Error(`Sky Taxi does not have a level with id "${requestedLevelId}".`);
}

levelNumber.textContent = `LEVEL ${String(level.id).padStart(2, "0")}`;
levelTitle.textContent = level.title;

const environment = createEnvironment(
  canvas,
  window.matchMedia("(prefers-reduced-motion: reduce)"),
  touchControls,
  level,
  flightStatus,
  passengerCount,
  deliveryCount,
  score,
  missionIndicator,
  pickupButton,
);

window.addEventListener("pagehide", () => environment.destroy(), { once: true });
