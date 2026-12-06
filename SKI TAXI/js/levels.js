export const LEVELS = Object.freeze([
  {
    id: 1,
    title: "Cloud City",
    status: "Playable",
    platforms: [
      {
        id: "cloud-city-start",
        x: 0.5,
        y: 0.55,
        width: 0.13,
        material: "cloud",
        zoneRatio: 0.72,
        phase: 0.4,
        passenger: { offset: -0.2, destination: "cloud-city-arrival" },
      },
      {
        id: "cloud-city-arrival",
        x: 0.66,
        y: 0.55,
        width: 0.13,
        material: "island",
        zoneRatio: 0.72,
        phase: 1.2,
      },
    ],
    obstacles: [
      { id: "west-cloud-rock", x: 0.32, y: 0.41, radius: 0.018, type: "rock", dangerous: true },
      { id: "upper-cloud-bank", x: 0.57, y: 0.34, radius: 0.022, type: "cloud", dangerous: true },
      { id: "east-weather-balloon", x: 0.84, y: 0.46, radius: 0.018, type: "balloon", dangerous: true },
    ],
  },
  {
    id: 2,
    title: "Cloudside Crossing",
    status: "Coming soon",
    platforms: [
      { id: "misty-dock", x: 0.3, y: 0.47, width: 0.17, material: "cloud", zoneRatio: 0.54, phase: 0.8, passenger: { offset: -0.22, destination: "high-meadow" } },
      { id: "high-meadow", x: 0.48, y: 0.36, width: 0.14, material: "island", zoneRatio: 0.58, phase: 2.1 },
      { id: "drift-stop", x: 0.66, y: 0.58, width: 0.18, material: "cloud", zoneRatio: 0.56, phase: 3.2, passenger: { offset: 0.2, destination: "cloud-garden" } },
      { id: "cloud-garden", x: 0.84, y: 0.43, width: 0.15, material: "island", zoneRatio: 0.54, phase: 4.4, passenger: { offset: -0.22, destination: "misty-dock" } },
    ],
  },
  {
    id: 3,
    title: "The Windy Way",
    status: "Coming soon",
    platforms: [
      { id: "windward-isle", x: 0.29, y: 0.6, width: 0.16, material: "island", zoneRatio: 0.56, phase: 1.3, passenger: { offset: -0.22, destination: "breeze-dock" } },
      { id: "breeze-dock", x: 0.45, y: 0.43, width: 0.15, material: "cloud", zoneRatio: 0.52, phase: 2.7 },
      { id: "crosswind-stop", x: 0.67, y: 0.52, width: 0.17, material: "island", zoneRatio: 0.56, phase: 3.6, passenger: { offset: 0.22, destination: "sky-shelter" } },
      { id: "sky-shelter", x: 0.85, y: 0.36, width: 0.14, material: "cloud", zoneRatio: 0.54, phase: 4.8, passenger: { offset: -0.22, destination: "windward-isle" } },
    ],
  },
  {
    id: 4,
    title: "Sunset Boulevard",
    status: "Coming soon",
    platforms: [
      { id: "amber-dock", x: 0.31, y: 0.49, width: 0.15, material: "cloud", zoneRatio: 0.56, phase: 0.9, passenger: { offset: -0.22, destination: "copper-garden" } },
      { id: "copper-garden", x: 0.5, y: 0.62, width: 0.17, material: "island", zoneRatio: 0.58, phase: 2, passenger: { offset: 0.22, destination: "last-light-stop" } },
      { id: "last-light-stop", x: 0.69, y: 0.41, width: 0.15, material: "cloud", zoneRatio: 0.54, phase: 3.7, passenger: { offset: -0.2, destination: "dusk-meadow" } },
      { id: "dusk-meadow", x: 0.84, y: 0.57, width: 0.16, material: "island", zoneRatio: 0.56, phase: 4.6 },
    ],
  },
  {
    id: 5,
    title: "Home Among the Stars",
    status: "Coming soon",
    platforms: [
      { id: "starlight-dock", x: 0.3, y: 0.39, width: 0.15, material: "island", zoneRatio: 0.54, phase: 0.5, passenger: { offset: -0.22, destination: "moon-cloud" } },
      { id: "moon-cloud", x: 0.48, y: 0.55, width: 0.17, material: "cloud", zoneRatio: 0.58, phase: 1.8, passenger: { offset: 0.22, destination: "constellation-stop" } },
      { id: "constellation-stop", x: 0.68, y: 0.42, width: 0.16, material: "island", zoneRatio: 0.56, phase: 3.3 },
      { id: "homeward-perch", x: 0.85, y: 0.62, width: 0.15, material: "cloud", zoneRatio: 0.54, phase: 4.5, passenger: { offset: -0.2, destination: "starlight-dock" } },
    ],
  },
]);
