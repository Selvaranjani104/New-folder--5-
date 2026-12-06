const STORAGE_KEYS = {
  soundEnabled: "sky-taxi.sound",
  musicEnabled: "sky-taxi.music",
  soundVolume: "sky-taxi.sound-volume",
  musicVolume: "sky-taxi.music-volume",
};

const CHORDS = [
  [261.63, 329.63, 392, 493.88],
  [220, 261.63, 329.63, 392],
  [174.61, 220, 261.63, 329.63],
  [196, 246.94, 293.66, 392],
];
const MELODY = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46];
const DEFAULT_SOUND_VOLUME = 0.68;
const DEFAULT_MUSIC_VOLUME = 0.42;

function readEnabled(key) {
  return localStorage.getItem(key) !== "false";
}

function readVolume(key, fallback) {
  const stored = localStorage.getItem(key);
  if (stored === null) return fallback;
  const volume = Number(stored);
  return Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : fallback;
}

let soundEnabled = readEnabled(STORAGE_KEYS.soundEnabled);
let musicEnabled = readEnabled(STORAGE_KEYS.musicEnabled);
let soundVolume = readVolume(STORAGE_KEYS.soundVolume, DEFAULT_SOUND_VOLUME);
let musicVolume = readVolume(STORAGE_KEYS.musicVolume, DEFAULT_MUSIC_VOLUME);
let audioContext = null;
let musicBus = null;
let effectsBus = null;
let engineGain = null;
let engineFilter = null;
let engineOscillators = [];
let engineIntensity = 0;
let musicVoices = [];
let musicTimer = 0;
let musicStep = 0;

function updateBusGain(bus, value, timeConstant) {
  if (!audioContext || !bus) return;
  bus.gain.setTargetAtTime(value, audioContext.currentTime, timeConstant);
}

function createAudioGraph() {
  if (audioContext) return audioContext;
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return null;

  try {
    audioContext = new AudioContextConstructor();
    const compressor = audioContext.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 18;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.006;
    compressor.release.value = 0.24;

    const master = audioContext.createGain();
    master.gain.value = 0.82;
    musicBus = audioContext.createGain();
    effectsBus = audioContext.createGain();
    musicBus.connect(master);
    effectsBus.connect(master);
    master.connect(compressor);
    compressor.connect(audioContext.destination);
    updateBusGain(musicBus, musicEnabled ? musicVolume : 0, 0.01);
    updateBusGain(effectsBus, soundEnabled ? soundVolume : 0, 0.01);
    return audioContext;
  } catch (error) {
    console.error("Sky Taxi could not initialize audio.", error);
    audioContext = null;
    return null;
  }
}

function createTone(destination, frequency, duration, volume, startOffset = 0, endFrequency = frequency, type = "sine") {
  if (!audioContext || !destination) return;
  const start = audioContext.currentTime + startOffset;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (endFrequency !== frequency) {
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.035, duration * 0.24));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function createCollisionNoise() {
  if (!audioContext || !effectsBus) return;
  const duration = 0.24;
  const buffer = audioContext.createBuffer(1, Math.ceil(audioContext.sampleRate * duration), audioContext.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) {
    samples[index] = (Math.random() * 2 - 1) * (1 - index / samples.length);
  }

  const source = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();
  const start = audioContext.currentTime;
  source.buffer = buffer;
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(850, start);
  filter.frequency.exponentialRampToValueAtTime(180, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.23, start + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(effectsBus);
  source.start(start);
  source.stop(start + duration);
}

function playEffectNow(effect) {
  switch (effect) {
    case "button":
      createTone(effectsBus, 590, 0.09, 0.075, 0, 790);
      break;
    case "pickup":
      createTone(effectsBus, 587.33, 0.2, 0.11, 0, 659.25);
      createTone(effectsBus, 783.99, 0.24, 0.1, 0.09, 987.77);
      createTone(effectsBus, 1046.5, 0.28, 0.075, 0.18, 1174.66);
      break;
    case "dropoff":
      createTone(effectsBus, 659.25, 0.28, 0.105, 0, 783.99);
      createTone(effectsBus, 830.61, 0.32, 0.09, 0.1, 987.77);
      createTone(effectsBus, 1046.5, 0.38, 0.085, 0.22, 1318.51);
      createTone(effectsBus, 1318.51, 0.46, 0.07, 0.36, 1567.98);
      break;
    case "collision":
      createCollisionNoise();
      createTone(effectsBus, 170, 0.25, 0.19, 0, 58, "triangle");
      break;
    case "warning":
      createTone(effectsBus, 740, 0.13, 0.11);
      createTone(effectsBus, 554.37, 0.15, 0.1, 0.18);
      break;
    case "landing":
      createTone(effectsBus, 440, 0.18, 0.07, 0, 392);
      createTone(effectsBus, 659.25, 0.24, 0.055, 0.08, 523.25);
      break;
    case "takeoff":
      createTone(effectsBus, 196, 0.38, 0.09, 0, 440, "triangle");
      createTone(effectsBus, 587.33, 0.2, 0.045, 0.12, 783.99);
      break;
    case "victory":
      [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
        createTone(effectsBus, frequency, 0.48, 0.105, index * 0.14);
      });
      break;
    case "failure":
      [587.33, 493.88, 392, 329.63].forEach((frequency, index) => {
        createTone(effectsBus, frequency, 0.36, 0.105, index * 0.17, frequency * 0.92, "triangle");
      });
      break;
    default:
      throw new Error(`Sky Taxi does not have a sound effect named "${effect}".`);
  }
}

function startMusic() {
  if (
    !audioContext
    || audioContext.state !== "running"
    || !musicEnabled
    || musicVolume === 0
    || musicVoices.length
  ) return;

  updateBusGain(musicBus, musicVolume, 0.12);
  musicStep = 0;
  const firstChord = CHORDS[0];
  musicVoices = firstChord.map((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = index === 0 ? "sine" : "triangle";
    oscillator.frequency.value = frequency;
    gain.gain.value = index === 0 ? 0.075 : 0.05;
    oscillator.connect(gain);
    gain.connect(musicBus);
    oscillator.start();
    return oscillator;
  });

  function scheduleMusicStep() {
    if (!audioContext || !musicEnabled || musicVolume === 0) {
      musicTimer = 0;
      return;
    }
    if (audioContext.state !== "running") {
      musicTimer = window.setTimeout(scheduleMusicStep, 820);
      return;
    }

    const now = audioContext.currentTime;
    const chord = CHORDS[Math.floor(musicStep / 4) % CHORDS.length];
    musicVoices.forEach((voice, index) => {
      voice.frequency.setTargetAtTime(chord[index], now, 0.72);
    });
    createTone(musicBus, MELODY[musicStep % MELODY.length], 0.95, 0.09, 0, MELODY[musicStep % MELODY.length]);
    musicStep += 1;
    musicTimer = window.setTimeout(scheduleMusicStep, 820);
  }

  scheduleMusicStep();
}

function stopMusic() {
  if (musicTimer) {
    window.clearTimeout(musicTimer);
    musicTimer = 0;
  }
  if (!audioContext) return;

  updateBusGain(musicBus, 0, 0.045);
  const stopAt = audioContext.currentTime + 0.2;
  for (const voice of musicVoices) voice.stop(stopAt);
  musicVoices = [];
}

function createEngine() {
  if (!audioContext || engineGain) return;
  engineFilter = audioContext.createBiquadFilter();
  engineGain = audioContext.createGain();
  engineFilter.type = "lowpass";
  engineFilter.frequency.value = 360;
  engineGain.gain.value = 0.0001;
  engineFilter.connect(engineGain);
  engineGain.connect(effectsBus);
  engineOscillators = ["sawtooth", "triangle"].map((type, index) => {
    const oscillator = audioContext.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = index === 0 ? 72 : 108;
    oscillator.connect(engineFilter);
    oscillator.start();
    return oscillator;
  });
}

function updateEngine() {
  if (!audioContext || audioContext.state !== "running") return;
  if (!soundEnabled || soundVolume === 0 || engineIntensity === 0) {
    updateBusGain(engineGain, 0, 0.12);
    return;
  }

  createEngine();
  const now = audioContext.currentTime;
  engineOscillators[0].frequency.setTargetAtTime(65 + engineIntensity * 70, now, 0.1);
  engineOscillators[1].frequency.setTargetAtTime(98 + engineIntensity * 94, now, 0.1);
  engineFilter.frequency.setTargetAtTime(250 + engineIntensity * 520, now, 0.12);
  updateBusGain(engineGain, 0.045 + engineIntensity * 0.11, 0.16);
}

function unlockAudio() {
  const context = createAudioGraph();
  if (!context) return;
  if (context.state === "running") {
    startMusic();
    updateEngine();
    return;
  }

  context.resume().then(() => {
    if (context.state !== "running") return;
    startMusic();
    updateEngine();
  }).catch((error) => {
    console.error("Sky Taxi could not resume audio after player input.", error);
  });
}

function handleInterfaceClick(event) {
  if (!(event.target instanceof Element)) return;
  const control = event.target.closest("button, a[href], input[type='checkbox'], input[type='range'], select");
  if (!control || control.matches(".touch-control, [data-pickup]")) return;
  unlockAudio();
  playSoundEffect("button");
}

document.addEventListener("pointerdown", unlockAudio);
document.addEventListener("keydown", unlockAudio);
document.addEventListener("click", handleInterfaceClick);

window.addEventListener("pagehide", () => {
  stopMusic();
  for (const oscillator of engineOscillators) oscillator.stop();
  if (audioContext && audioContext.state !== "closed") {
    audioContext.close().catch((error) => {
      console.error("Sky Taxi could not close its audio context.", error);
    });
  }
}, { once: true });

export function getAudioSettings() {
  return { soundEnabled, musicEnabled, soundVolume, musicVolume };
}

export function setSoundEnabled(enabled) {
  if (typeof enabled !== "boolean") throw new TypeError("Sound enabled must be a boolean.");
  soundEnabled = enabled;
  localStorage.setItem(STORAGE_KEYS.soundEnabled, String(enabled));
  updateBusGain(effectsBus, enabled ? soundVolume : 0, 0.08);
  updateEngine();
}

export function setMusicEnabled(enabled) {
  if (typeof enabled !== "boolean") throw new TypeError("Music enabled must be a boolean.");
  musicEnabled = enabled;
  localStorage.setItem(STORAGE_KEYS.musicEnabled, String(enabled));
  if (enabled) {
    updateBusGain(musicBus, musicVolume, 0.12);
    startMusic();
  } else {
    stopMusic();
  }
}

export function setSoundVolume(volume) {
  if (!Number.isFinite(volume) || volume < 0 || volume > 1) {
    throw new RangeError("Sound volume must be between 0 and 1.");
  }
  soundVolume = volume;
  localStorage.setItem(STORAGE_KEYS.soundVolume, String(volume));
  updateBusGain(effectsBus, soundEnabled ? soundVolume : 0, 0.08);
  updateEngine();
}

export function setMusicVolume(volume) {
  if (!Number.isFinite(volume) || volume < 0 || volume > 1) {
    throw new RangeError("Music volume must be between 0 and 1.");
  }
  musicVolume = volume;
  localStorage.setItem(STORAGE_KEYS.musicVolume, String(volume));
  if (volume === 0) {
    stopMusic();
  } else {
    updateBusGain(musicBus, musicEnabled ? musicVolume : 0, 0.12);
    startMusic();
  }
}

export function playSoundEffect(effect) {
  if (!soundEnabled || soundVolume === 0 || !audioContext) return;
  if (audioContext.state !== "running") {
    audioContext.resume().then(() => {
      if (audioContext && audioContext.state === "running" && soundEnabled && soundVolume > 0) {
        playEffectNow(effect);
      }
    }).catch((error) => {
      console.error("Sky Taxi could not play a sound effect.", error);
    });
    return;
  }
  playEffectNow(effect);
}

export function setTaxiEngineIntensity(intensity) {
  if (!Number.isFinite(intensity)) throw new TypeError("Taxi engine intensity must be a finite number.");
  engineIntensity = Math.min(1, Math.max(0, intensity));
  updateEngine();
}
