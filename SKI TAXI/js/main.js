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

const levelMarkup = LEVELS.map((level) => `
  <div class="level-row${level.status === "Playable" ? " is-playable" : ""}">
    <span class="level-number">${String(level.id).padStart(2, "0")}</span>
    <span class="level-name">${level.title}</span>
    <span class="level-status${level.status === "Playable" ? " is-playable" : ""}">${level.status}</span>
  </div>
`).join("");
const additionalLevelLinks = LEVELS
  .filter((level) => level.id !== 1 && level.status === "Playable")
  .map((level) => `
    <a class="environment-preview-link" href="game.html?level=${level.id}" data-environment-preview>Play ${level.title} <span aria-hidden="true">↗</span></a>
  `)
  .join("");

const views = {
  levels: `
    <div class="screen-topline">
      <button class="screen-back" type="button" data-back><span aria-hidden="true">←</span> Back</button>
      <p class="modal-kicker">YOUR ADVENTURE AWAITS</p>
    </div>
    <h2 id="dialog-title">Pick your destination</h2>
    <p class="modal-description">Fly Cloud City, Windy Sky, Sky Highway, Storm Valley, and the final challenge in the Sky Kingdom.</p>
    <div class="level-list">${levelMarkup}</div>
    <div class="info-note">The Sky Kingdom is the final challenge: complete four royal deliveries through lightning, gusts, and turbulence.</div>
    <a class="environment-preview-link" href="game.html?level=1" data-environment-preview>Play Cloud City <span aria-hidden="true">↗</span></a>
    ${additionalLevelLinks}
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
    </ol>
    <div class="info-note">Hazards damage your taxi. Later levels combine strong gusts, turbulence, and timed lightning; follow strike warnings and refuel at marked platforms.</div>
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
  modalContent.removeAttribute("aria-hidden");
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && dialog.open) dialog.close();
});

window.addEventListener("pagehide", () => {
  sky.destroy();
  motionPreference.removeEventListener("change", applyMotionPreference);
}, { once: true });
