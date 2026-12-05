import { LEVELS } from "./levels.js";
import { createSky } from "./sky.js";

const dialog = document.querySelector(".modal");
const modalContent = document.querySelector(".modal-content");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const canvas = document.querySelector(".sky-canvas");

if (!(dialog instanceof HTMLDialogElement) || !(modalContent instanceof HTMLElement) || !(canvas instanceof HTMLCanvasElement)) {
  throw new Error("Sky Taxi could not initialize its landing page.");
}

const sky = createSky(canvas, motionPreference);
let motionEnabled = !motionPreference.matches;

const levelMarkup = LEVELS.map((level) => `
  <div class="level-row">
    <span class="level-number">${String(level.id).padStart(2, "0")}</span>
    <span class="level-name">${level.title}</span>
    <span class="level-status">${level.status}</span>
  </div>
`).join("");

const views = {
  levels: `
    <p class="modal-kicker">YOUR ADVENTURE AWAITS</p>
    <h2 id="dialog-title">Pick your destination</h2>
    <p class="modal-description">Five little chapters are planned for your journey. The skies are getting ready.</p>
    <div class="level-list">${levelMarkup}</div>
    <div class="info-note">Your first flight is being prepared. Check back soon to take off.</div>
  `,
  "how-to-play": `
    <p class="modal-kicker">A NOTE FROM THE PILOT</p>
    <h2 id="dialog-title">How to play</h2>
    <p class="modal-description">Your taxi's adventure is still up in the clouds. We're putting the finishing touches on a lovely little journey.</p>
    <div class="info-note">No controls to learn just yet. The game will be ready for boarding soon.</div>
    <button class="modal-done" type="button" data-close>Sounds lovely</button>
  `,
  settings: `
    <p class="modal-kicker">MAKE YOURSELF AT HOME</p>
    <h2 id="dialog-title">Settings</h2>
    <p class="modal-description">A couple of little comforts for your time above the clouds.</p>
    <label class="setting-row">
      <span class="setting-copy"><strong>Floating clouds</strong><span>Subtle motion in the sky</span></span>
      <span class="switch"><input type="checkbox" data-motion-toggle aria-label="Enable floating clouds"><span class="switch-track"></span></span>
    </label>
    <button class="modal-done" type="button" data-close>All set</button>
  `,
};

function openDialog(view) {
  modalContent.innerHTML = views[view];
  if (view === "settings") {
    const toggle = modalContent.querySelector("[data-motion-toggle]");
    toggle.checked = motionEnabled;
    toggle.addEventListener("change", () => {
      motionEnabled = toggle.checked;
      sky.setMotionEnabled(motionEnabled && !motionPreference.matches);
    });
  }
  dialog.showModal();
}

document.querySelectorAll("[data-open]").forEach((button) => {
  button.addEventListener("click", () => openDialog(button.dataset.open));
});

modalContent.addEventListener("click", (event) => {
  if (event.target.closest("[data-close]")) dialog.close();
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && dialog.open) dialog.close();
});

window.addEventListener("pagehide", () => sky.destroy(), { once: true });
