import { createEnvironment } from "./environment.js";
import { LEVELS } from "./levels.js";
import { readPlayerProgress } from "./progress.js";

const canvas = document.querySelector(".environment-canvas");
const touchControls = document.querySelector(".touch-controls");
const levelNumber = document.querySelector("[data-level-number]");
const levelTitle = document.querySelector("[data-level-title]");
const flightStatus = document.querySelector("[data-flight-status]");
const passengerCount = document.querySelector("[data-passenger-count]");
const deliveryCount = document.querySelector("[data-delivery-count]");
const score = document.querySelector("[data-score]");
const missionIndicator = document.querySelector("[data-mission-indicator]");
const deliveryObjectives = document.querySelector("[data-delivery-objectives]");
const windDisplay = document.querySelector("[data-wind-display]");
const pickupButton = document.querySelector("[data-pickup]");
const gameMode = document.querySelector("[data-game-mode]");
const tutorialOverlay = document.querySelector("[data-tutorial-overlay]");
const startLevelButton = document.querySelector("[data-start-level]");
const completionOverlay = document.querySelector("[data-level-completion]");
const restartLevelButton = document.querySelector("[data-restart-level]");
const nextLevelButton = document.querySelector("[data-next-level]");
const healthDisplay = document.querySelector("[data-health-display]");
const gameOverOverlay = document.querySelector("[data-game-over-overlay]");
const retryGameButton = document.querySelector("[data-retry-game]");
const fuelDisplay = document.querySelector("[data-fuel-display]");
const clockDisplay = document.querySelector("[data-clock-display]");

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
  || !(deliveryObjectives instanceof HTMLOListElement)
  || !(windDisplay instanceof HTMLElement)
  || !(pickupButton instanceof HTMLButtonElement)
  || !(gameMode instanceof HTMLElement)
  || !(tutorialOverlay instanceof HTMLElement)
  || !(startLevelButton instanceof HTMLButtonElement)
  || !(completionOverlay instanceof HTMLElement)
  || !(restartLevelButton instanceof HTMLButtonElement)
  || !(nextLevelButton instanceof HTMLButtonElement)
  || !(healthDisplay instanceof HTMLElement)
  || !(gameOverOverlay instanceof HTMLElement)
  || !(retryGameButton instanceof HTMLButtonElement)
  || !(fuelDisplay instanceof HTMLElement)
  || !(clockDisplay instanceof HTMLElement)
) {
  throw new Error("Sky Taxi could not initialize its game screen.");
}

const requestedLevelId = Number(new URLSearchParams(window.location.search).get("level") || 1);
const level = LEVELS.find((candidate) => candidate.id === requestedLevelId);
if (!level) {
  throw new Error(`Sky Taxi does not have a level with id "${requestedLevelId}".`);
}

const progress = readPlayerProgress();
const levelUnlocked = level.status === "Playable"
  && (
    level.id === 1
    || progress.completedLevels.includes(level.id)
    || progress.completedLevels.includes(level.id - 1)
  );

if (!levelUnlocked) {
  const selectionUrl = new URL("index.html", window.location.href);
  selectionUrl.searchParams.set("screen", "levels");
  selectionUrl.searchParams.set("locked", String(level.id));
  window.location.replace(selectionUrl);
} else {
  initializeGame(level);
}

function initializeGame(activeLevel) {
  levelNumber.textContent = `LEVEL ${String(activeLevel.id).padStart(2, "0")}`;
  levelTitle.textContent = activeLevel.title;
  gameMode.textContent = "PLAYABLE LEVEL";
  document.title = `${activeLevel.title} — SKY TAXI`;
  tutorialOverlay.hidden = activeLevel.id !== 1;
  completionOverlay.hidden = true;

  const environment = createEnvironment(
    canvas,
    window.matchMedia("(prefers-reduced-motion: reduce)"),
    touchControls,
    activeLevel,
    flightStatus,
    passengerCount,
    deliveryCount,
    score,
    missionIndicator,
    pickupButton,
    completionOverlay,
    activeLevel.id === 1,
    healthDisplay,
    gameOverOverlay,
    deliveryObjectives,
    windDisplay,
    fuelDisplay,
    clockDisplay,
  );

  function startLevel() {
    tutorialOverlay.hidden = true;
    environment.start();
  }

  function restartLevel() {
    window.location.reload();
  }

  function retryGame() {
    if (!environment.retryFromCheckpoint()) restartLevel();
  }

  function goToNextLevel() {
    const nextPlayableLevel = LEVELS.find((candidate) => (
      candidate.id > activeLevel.id && candidate.status === "Playable"
    ));
    const currentProgress = readPlayerProgress();
    const allLevelsComplete = LEVELS.every((candidate) => (
      currentProgress.completedLevels.includes(candidate.id)
    ));
    const destination = nextPlayableLevel
      ? `game.html?level=${nextPlayableLevel.id}`
      : allLevelsComplete
        ? "game.html?level=1"
        : "index.html";
    window.location.assign(destination);
  }

  const hasNextLevel = LEVELS.some((candidate) => (
    candidate.id > activeLevel.id && candidate.status === "Playable"
  ));
  if (!hasNextLevel) {
    const allLevelsComplete = LEVELS.every((candidate) => (
      progress.completedLevels.includes(candidate.id)
    ));
    nextLevelButton.textContent = allLevelsComplete ? "Play Again" : "Main menu";
  }
  if (activeLevel.id === 1) startLevelButton.addEventListener("click", startLevel);
  restartLevelButton.addEventListener("click", restartLevel);
  nextLevelButton.addEventListener("click", goToNextLevel);
  retryGameButton.addEventListener("click", retryGame);

  window.addEventListener("pagehide", () => {
    environment.destroy();
    startLevelButton.removeEventListener("click", startLevel);
    restartLevelButton.removeEventListener("click", restartLevel);
    nextLevelButton.removeEventListener("click", goToNextLevel);
    retryGameButton.removeEventListener("click", retryGame);
  }, { once: true });
}
