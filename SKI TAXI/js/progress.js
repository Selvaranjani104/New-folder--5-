const PROGRESS_STORAGE_KEY = "sky-taxi.progress";

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonNegativeInteger(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function isScoreMap(value) {
  return isRecord(value) && Object.entries(value).every(([levelId, score]) => (
    /^[1-9]\d*$/.test(levelId) && isNonNegativeInteger(score)
  ));
}

function isStarMap(value) {
  return isRecord(value) && Object.entries(value).every(([levelId, stars]) => (
    /^[1-9]\d*$/.test(levelId) && Number.isInteger(stars) && stars >= 1 && stars <= 3
  ));
}

function emptyProgress() {
  return {
    version: 1,
    totalScore: 0,
    highScore: 0,
    completedLevels: [],
    bestScores: {},
    bestStars: {},
    totalStars: 0,
  };
}

export function readPlayerProgress() {
  const storedProgress = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
  if (storedProgress === null) return emptyProgress();

  let progress;
  try {
    progress = JSON.parse(storedProgress);
  } catch {
    throw new Error("Saved Sky Taxi progress is not valid JSON.");
  }

  if (
    !isRecord(progress)
    || progress.version !== 1
    || !isNonNegativeInteger(progress.totalScore)
    || !isNonNegativeInteger(progress.highScore)
    || !Array.isArray(progress.completedLevels)
    || !progress.completedLevels.every((levelId) => Number.isInteger(levelId) && levelId > 0)
    || new Set(progress.completedLevels).size !== progress.completedLevels.length
    || !isScoreMap(progress.bestScores)
    || !isStarMap(progress.bestStars)
  ) {
    throw new Error("Saved Sky Taxi progress has an unsupported or invalid format.");
  }

  const totalStars = Object.values(progress.bestStars).reduce((sum, stars) => sum + stars, 0);
  return { ...progress, totalStars };
}

export function saveLevelResult(levelId, score, stars) {
  if (!Number.isInteger(levelId) || levelId < 1) {
    throw new Error("Sky Taxi cannot save a result for an invalid level.");
  }
  if (!isNonNegativeInteger(score) || !Number.isInteger(stars) || stars < 1 || stars > 3) {
    throw new Error("Sky Taxi cannot save an invalid level score or star rating.");
  }

  const progress = readPlayerProgress();
  const levelKey = String(levelId);
  const bestScores = {
    ...progress.bestScores,
    [levelKey]: Math.max(progress.bestScores[levelKey] || 0, score),
  };
  const bestStars = {
    ...progress.bestStars,
    [levelKey]: Math.max(progress.bestStars[levelKey] || 0, stars),
  };
  const completedLevels = [...new Set([...progress.completedLevels, levelId])].sort((a, b) => a - b);
  const updatedProgress = {
    version: 1,
    totalScore: progress.totalScore + score,
    highScore: Math.max(progress.highScore, score),
    completedLevels,
    bestScores,
    bestStars,
  };

  if (!Number.isSafeInteger(updatedProgress.totalScore)) {
    throw new Error("Sky Taxi player score exceeded the supported range.");
  }

  window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(updatedProgress));
  const totalStars = Object.values(bestStars).reduce((sum, rating) => sum + rating, 0);
  return { ...updatedProgress, totalStars };
}
