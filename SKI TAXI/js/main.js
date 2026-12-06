import { LEVELS } from "./levels.js";
import { createSky } from "./sky.js";

const dialog = document.querySelector(".modal");
const modalContent = document.querySelector(".modal-content");
const screenLoader = document.querySelector(".screen-loader");
const loaderMessage = document.querySelector(".loader-message");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const canvas = document.querySelector(".sky-canvas");

if (
  !(dialog instanceof HTMLDialogElement)
  || !(modalContent instanceof HTMLElement)
  || !(screenLoader instanceof HTMLElement)
  || !(loaderMessage instanceof HTMLElement)
  || !(canvas instanceof HTMLCanvasElement)
) {
  throw new Error("Sky Taxi could not initialize its landing page.");
}

const sky = createSky(canvas, motionPreference);
const storedMotion = localStorage.getItem("sky-taxi.motion");
let motionEnabled = storedMotion === null ? !motionPreference.matches : storedMotion === "true";
let soundEnabled = localStorage.getItem("sky-taxi.sound") !== "false";
let musicEnabled = localStorage.getItem("sky-taxi.music") !== "false";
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
  <div class="level-row">
    <span class="level-number">${String(level.id).padStart(2, "0")}</span>
    <span class="level-name">${level.title}</span>
    <span class="level-status">${level.status}</span>
  </div>
`).join("");

const views = {
  levels: `
    <div class="screen-topline">
      <button class="screen-back" type="button" data-back><span aria-hidden="true">←</span> Back</button>
      <p class="modal-kicker">YOUR ADVENTURE AWAITS</p>
    </div>
    <h2 id="dialog-title">Pick your destination</h2>
    <p class="modal-description">Choose a chapter for your journey. Each one brings a new stretch of sky to explore.</p>
    <div class="level-list">${levelMarkup}</div>
    <div class="info-note">Your first flight is being prepared. Levels will be ready to board soon.</div>
    <a class="environment-preview-link" href="game.html" data-environment-preview>Preview the sky <span aria-hidden="true">↗</span></a>
  `,
  "how-to-play": `
    <div class="screen-topline">
      <button class="screen-back" type="button" data-back><span aria-hidden="true">←</span> Back</button>
      <p class="modal-kicker">A NOTE FROM THE PILOT</p>
    </div>
    <h2 id="dialog-title">How to play</h2>
    <p class="modal-description">A few simple steps will make every trip a lovely one.</p>
    <ol class="instruction-list">
      <li><span class="instruction-number">01</span><span><strong>Choose a destination</strong><small>Pick a chapter from the level map.</small></span></li>
      <li><span class="instruction-number">02</span><span><strong>Guide your taxi</strong><small>Use the arrow keys or your chosen touch controls to follow the route.</small></span></li>
      <li><span class="instruction-number">03</span><span><strong>Pick up your passengers</strong><small>Keep an eye out for travelers along the way.</small></span></li>
      <li><span class="instruction-number">04</span><span><strong>Land at your destination</strong><small>Finish the trip to add to your total score.</small></span></li>
    </ol>
    <div class="info-note">Your first flight is still being prepared. These controls will be ready when the game takes off.</div>
  `,
  settings: `
    <div class="screen-topline">
      <button class="screen-back" type="button" data-back><span aria-hidden="true">←</span> Back</button>
      <p class="modal-kicker">MAKE YOURSELF AT HOME</p>
    </div>
    <h2 id="dialog-title">Settings</h2>
    <p class="modal-description">Set things up just the way you like. Preferences are saved on this device.</p>
    <label class="setting-row">
      <span class="setting-copy"><strong>Sound effects</strong><span>Little details from your flight</span></span>
      <span class="switch"><input type="checkbox" data-preference="sound" aria-label="Enable sound effects"><span class="switch-track"></span></span>
    </label>
    <label class="setting-row">
      <span class="setting-copy"><strong>Music</strong><span>A soundtrack for the skies</span></span>
      <span class="switch"><input type="checkbox" data-preference="music" aria-label="Enable music"><span class="switch-track"></span></span>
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
      modalContent.querySelector('[data-preference="sound"]').checked = soundEnabled;
      modalContent.querySelector('[data-preference="music"]').checked = musicEnabled;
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

modalContent.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return;

  if (target.dataset.preference === "sound") {
    soundEnabled = target.checked;
    localStorage.setItem("sky-taxi.sound", String(soundEnabled));
  } else if (target.dataset.preference === "music") {
    musicEnabled = target.checked;
    localStorage.setItem("sky-taxi.music", String(musicEnabled));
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
