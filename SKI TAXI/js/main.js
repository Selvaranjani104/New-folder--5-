import { LEVELS } from "./levels.js";
import { readPlayerProgress } from "./progress.js";
import { createSky } from "./sky.js";
import {
  getAudioSettings,
  setMusicEnabled,
  setMusicVolume,
  setSoundEnabled,
  setSoundVolume,
} from "./audio.js";

const dialog = document.querySelector(".modal");
const modalContent = document.querySelector(".modal-content");
const screenLoader = document.querySelector(".screen-loader");
const loaderMessage = document.querySelector(".loader-message");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const canvas = document.querySelector(".sky-canvas");
const playerTotalScore = document.querySelector("[data-player-total-score]");
const playerProgress = document.querySelector("[data-player-progress]");

if (
  !(dialog instanceof HTMLDialogElement)
  || !(modalContent instanceof HTMLElement)
  || !(screenLoader instanceof HTMLElement)
  || !(loaderMessage instanceof HTMLElement)
  || !(canvas instanceof HTMLCanvasElement)
  || !(playerTotalScore instanceof HTMLElement)
  || !(playerProgress instanceof HTMLElement)
) {
  throw new Error("Sky Taxi could not initialize its landing page.");
}

const savedProgress = readPlayerProgress();
playerTotalScore.textContent = savedProgress.totalScore.toLocaleString();
playerProgress.textContent = `${savedProgress.completedLevels.length} / ${LEVELS.length} levels · ${savedProgress.totalStars} stars`;
const completedLevelIds = new Set(savedProgress.completedLevels);
const allLevelsComplete = LEVELS.every((level) => completedLevelIds.has(level.id));
const unlockedLevelCount = LEVELS.filter((level) => (
  level.status === "Playable"
  && (level.id === 1 || completedLevelIds.has(level.id) || completedLevelIds.has(level.id - 1))
)).length;

const sky = createSky(canvas, motionPreference);
const storedMotion = localStorage.getItem("sky-taxi.motion");
let motionEnabled = storedMotion === null ? !motionPreference.matches : storedMotion === "true";
const storedControls = localStorage.getItem("sky-taxi.controls");
let controlsPreference = storedControls === "touch" ? "touch" : "keyboard";
let transitionTimeout;

function applyMotionPreference() {
  sky.setMotionEnabled(motionEnabled && !motionPreference.matches);
  const motionToggle = modalContent.querySelector('[data-preference="motion"]');
  if (motionToggle instanceof HTMLInputElement) {
    motionToggle.checked = motionEnabled && !motionPreference.matches;
  }
}

applyMotionPreference();
motionPreference.addEventListener("change", applyMotionPreference);

const levelDescriptions = {
  1: "A first flight, a waiting passenger, and a gentle landing.",
  2: "Two deliveries through shifting winds and moving hazards.",
  3: "Narrow runways, checkpoints, and a longer route.",
  4: "A stormy valley with lightning, strong gusts, and turbulence.",
  5: "Four royal deliveries through the most challenging skies.",
};
const levelMarkup = LEVELS.map((level) => {
  const completed = completedLevelIds.has(level.id);
  const unlocked = level.status === "Playable"
    && (level.id === 1 || completed || completedLevelIds.has(level.id - 1));
  const previousLevel = LEVELS.find((candidate) => candidate.id === level.id - 1);
  const status = completed ? "COMPLETED" : unlocked ? "READY TO FLY" : "LOCKED";
  const bestStars = savedProgress.bestStars[String(level.id)] || 0;
  const bestScore = savedProgress.bestScores[String(level.id)];
  const stars = Array.from({ length: 3 }, (_, index) => (
    `<span${index < bestStars ? ' class="is-earned"' : ""} aria-hidden="true">★</span>`
  )).join("");
  const element = unlocked ? "a" : "article";
  const attributes = unlocked
    ? `href="game.html?level=${level.id}" data-environment-preview aria-label="Level ${level.id}, ${level.title}, ${completed ? "completed" : "ready to fly"}"`
    : `aria-disabled="true" aria-label="Level ${level.id}, ${level.title}, locked. Complete ${previousLevel ? previousLevel.title : "the previous level"} to unlock it."`;
  const scoreLabel = bestScore === undefined ? "New flight" : `Best ${bestScore.toLocaleString()} pts`;

  return `
    <${element} class="level-card${unlocked ? " is-unlocked" : " is-locked"}${completed ? " is-completed" : ""}" ${attributes}>
      <span class="level-card-heading">
        <span class="level-card-number">FLIGHT ${String(level.id).padStart(2, "0")}</span>
        <span class="level-card-status">${status}</span>
      </span>
      <strong class="level-card-title">${level.title}</strong>
      <span class="level-card-description">${levelDescriptions[level.id]}</span>
      <span class="level-card-meta">
        <span class="level-card-stars" role="img" aria-label="${bestStars} of 3 best stars">${stars}</span>
        <span class="level-card-score">${scoreLabel}</span>
      </span>
    </${element}>
  `;
}).join("");
const hasLockedRedirect = new URLSearchParams(window.location.search).has("locked");
const lockedNotice = hasLockedRedirect
  ? '<p class="level-unlock-note" role="status">Complete the previous flight to unlock that destination.</p>'
  : "";
const victoryBanner = allLevelsComplete
  ? `
    <div class="level-victory-banner">
      <span class="victory-banner-crown" aria-hidden="true">♛</span>
      <span><strong>Every sky is yours.</strong><small>Your full journey is complete. Ready to fly again?</small></span>
      <a href="game.html?level=1" data-environment-preview>Play again <span aria-hidden="true">↗</span></a>
    </div>
  `
  : "";

const views = {
  levels: `
    <div class="screen-topline">
      <button class="screen-back" type="button" data-back><span aria-hidden="true">←</span> Back</button>
      <p class="modal-kicker">YOUR ADVENTURE AWAITS</p>
    </div>
    <h2 id="dialog-title">Pick your destination</h2>
    <p class="modal-description">Five skies, five journeys. Complete a flight to open the next destination.</p>
    <div class="level-progress-summary"><span>YOUR FLIGHT PATH</span><strong>${unlockedLevelCount} / ${LEVELS.length} DESTINATIONS OPEN</strong></div>
    ${lockedNotice}
    ${victoryBanner}
    <div class="level-grid" role="group" aria-label="Five Sky Taxi levels">${levelMarkup}</div>
    <div class="info-note">Land on marked fuel stations, watch the timer and hazard warnings, and deliver every passenger to the right platform.</div>
  `,
  "how-to-play": `
    <div class="screen-topline">
      <button class="screen-back" type="button" data-back><span aria-hidden="true">←</span> Back</button>
      <p class="modal-kicker">A NOTE FROM THE PILOT</p>
    </div>
    <h2 id="dialog-title">How to play</h2>
    <p class="modal-description">Your first trip is a short flight across Cloud City.</p>
    <ol class="instruction-list">
      <li><span class="instruction-number">01</span><span><strong>Fly your taxi</strong><small>Use the arrow keys or WASD to steer. Ease off to slow down; touch players can hold the on-screen arrows.</small></span></li>
      <li><span class="instruction-number">02</span><span><strong>Land gently</strong><small>Settle onto the glowing starting platform. Slow down before you touch the pad.</small></span></li>
      <li><span class="instruction-number">03</span><span><strong>Pick up your passenger</strong><small>While safely landed, press E or tap Pick up passenger.</small></span></li>
      <li><span class="instruction-number">04</span><span><strong>Deliver them safely</strong><small>Follow the glowing destination marker, land on that platform, then press E or tap Drop off passenger.</small></span></li>
      <li><span class="instruction-number">05</span><span><strong>Manage your flight</strong><small>Keep an eye on fuel and mission time. Land on marked fuel stations to refill; checkpoints save your place on longer routes.</small></span></li>
    </ol>
    <div class="info-note">Hazards damage your taxi. Later levels add strong gusts, turbulence, and timed lightning; follow strike warnings and use the HUD to track health, passengers, and mission progress.</div>
  `,
  settings: `
    <div class="screen-topline">
      <button class="screen-back" type="button" data-back><span aria-hidden="true">←</span> Back</button>
      <p class="modal-kicker">MAKE YOURSELF AT HOME</p>
    </div>
    <h2 id="dialog-title">Settings</h2>
    <p class="modal-description">Set things up just the way you like. Audio starts after your first interaction; preferences are saved on this device.</p>
    <label class="setting-row">
      <span class="setting-copy"><strong>Sound effects</strong><span>Little details from your flight</span></span>
      <span class="switch"><input type="checkbox" data-preference="sound" aria-label="Enable sound effects"><span class="switch-track"></span></span>
    </label>
    <label class="volume-row">
      <span class="setting-copy"><strong>Sound volume</strong><span>Engines, chimes, and warnings</span></span>
      <input class="volume-control" type="range" min="0" max="1" step="0.01" data-preference="sound-volume" aria-label="Sound effects volume" aria-valuetext="68 percent">
      <output class="volume-value" data-volume-output="sound-volume">68%</output>
    </label>
    <label class="setting-row">
      <span class="setting-copy"><strong>Music</strong><span>A soundtrack for the skies</span></span>
      <span class="switch"><input type="checkbox" data-preference="music" aria-label="Enable music"><span class="switch-track"></span></span>
    </label>
    <label class="volume-row">
      <span class="setting-copy"><strong>Music volume</strong><span>Soft ambient flight music</span></span>
      <input class="volume-control" type="range" min="0" max="1" step="0.01" data-preference="music-volume" aria-label="Music volume" aria-valuetext="42 percent">
      <output class="volume-value" data-volume-output="music-volume">42%</output>
    </label>
    <label class="setting-row">
      <span class="setting-copy"><strong>Floating clouds</strong><span>Subtle motion in the sky</span></span>
      <span class="switch"><input type="checkbox" data-preference="motion" aria-label="Enable floating clouds"><span class="switch-track"></span></span>
    </label>
    <label class="control-setting">
      <span class="setting-copy"><strong>Control preference</strong><span>Choose how you would like to steer</span></span>
      <select data-controls aria-label="Control preference">
        <option value="keyboard">Keyboard</option>
        <option value="touch">Touch</option>
      </select>
    </label>
    <button class="modal-done" type="button" data-back>All set</button>
  `,
};

function showLoading(message) {
  window.clearTimeout(transitionTimeout);
  loaderMessage.textContent = message;
  screenLoader.setAttribute("aria-hidden", "false");
  modalContent.setAttribute("aria-hidden", "true");
  dialog.classList.add("is-loading");
}

function finishTransition(callback) {
  transitionTimeout = window.setTimeout(() => {
    callback();
    screenLoader.setAttribute("aria-hidden", "true");
    transitionTimeout = undefined;
  }, 480);
}

function openDialog(view) {
  if (typeof view !== "string" || !Object.hasOwn(views, view)) {
    throw new Error(`Sky Taxi does not have a screen named "${view}".`);
  }

  dialog.classList.toggle("is-level-select", view === "levels");
  if (!dialog.open) dialog.showModal();
  showLoading("Taking the scenic route…");
  finishTransition(() => {
    modalContent.innerHTML = views[view];
    modalContent.removeAttribute("aria-hidden");
    dialog.classList.remove("is-loading");
    if (view === "settings") {
      const audioSettings = getAudioSettings();
      modalContent.querySelector('[data-preference="sound"]').checked = audioSettings.soundEnabled;
      modalContent.querySelector('[data-preference="music"]').checked = audioSettings.musicEnabled;
      const soundVolumeControl = modalContent.querySelector('[data-preference="sound-volume"]');
      const musicVolumeControl = modalContent.querySelector('[data-preference="music-volume"]');
      soundVolumeControl.value = String(audioSettings.soundVolume);
      musicVolumeControl.value = String(audioSettings.musicVolume);
      soundVolumeControl.setAttribute("aria-valuetext", `${Math.round(audioSettings.soundVolume * 100)} percent`);
      musicVolumeControl.setAttribute("aria-valuetext", `${Math.round(audioSettings.musicVolume * 100)} percent`);
      modalContent.querySelector('[data-volume-output="sound-volume"]').value = `${Math.round(audioSettings.soundVolume * 100)}%`;
      modalContent.querySelector('[data-volume-output="music-volume"]').value = `${Math.round(audioSettings.musicVolume * 100)}%`;
      modalContent.querySelector('[data-preference="motion"]').checked = motionEnabled && !motionPreference.matches;
      modalContent.querySelector("[data-controls]").value = controlsPreference;
    }
    modalContent.querySelector("[data-back]").focus({ preventScroll: true });
  });
}

document.querySelectorAll("[data-open]").forEach((button) => {
  button.addEventListener("click", () => openDialog(button.dataset.open));
});

function returnToMenu() {
  showLoading("Gliding back to the main menu…");
  finishTransition(() => dialog.close());
}

modalContent.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const previewLink = event.target.closest("[data-environment-preview]");
  if (previewLink instanceof HTMLAnchorElement) {
    event.preventDefault();
    showLoading("Preparing your sky…");
    finishTransition(() => window.location.assign(previewLink.href));
    return;
  }
  if (event.target.closest("[data-back]")) returnToMenu();
});

modalContent.addEventListener("input", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || target.type !== "range") return;
  const volume = Number(target.value);
  if (target.dataset.preference === "sound-volume") {
    setSoundVolume(volume);
  } else if (target.dataset.preference === "music-volume") {
    setMusicVolume(volume);
  } else {
    return;
  }

  const output = modalContent.querySelector(`[data-volume-output="${target.dataset.preference}"]`);
  if (output instanceof HTMLOutputElement) output.value = `${Math.round(volume * 100)}%`;
  target.setAttribute("aria-valuetext", `${Math.round(volume * 100)} percent`);
});

modalContent.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return;

  if (target.dataset.preference === "sound") {
    setSoundEnabled(target.checked);
  } else if (target.dataset.preference === "music") {
    setMusicEnabled(target.checked);
  } else if (target.dataset.preference === "motion") {
    motionEnabled = target.checked;
    localStorage.setItem("sky-taxi.motion", String(motionEnabled));
    applyMotionPreference();
  } else if (target.matches("[data-controls]")) {
    controlsPreference = target.value;
    localStorage.setItem("sky-taxi.controls", controlsPreference);
  }
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

dialog.addEventListener("close", () => {
  window.clearTimeout(transitionTimeout);
  screenLoader.setAttribute("aria-hidden", "true");
  dialog.classList.remove("is-loading");
  dialog.classList.remove("is-level-select");
  modalContent.removeAttribute("aria-hidden");
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && dialog.open) dialog.close();
});

if (new URLSearchParams(window.location.search).get("screen") === "levels") {
  openDialog("levels");
}

window.addEventListener("pagehide", () => {
  sky.destroy();
  motionPreference.removeEventListener("change", applyMotionPreference);
}, { once: true });
