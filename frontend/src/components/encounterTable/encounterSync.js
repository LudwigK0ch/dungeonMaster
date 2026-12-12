export const ENCOUNTER_SESSION_KEY = "dungeon-master-current-encounter";
export const ENCOUNTER_CHANNEL_NAME = "dungeon-master-encounter";

export const createEncounterChannel = () => {
  if (typeof BroadcastChannel === "undefined") return null;
  return new BroadcastChannel(ENCOUNTER_CHANNEL_NAME);
};

export const readEncounterSnapshot = () => {
  try {
    const savedEncounter = sessionStorage.getItem(ENCOUNTER_SESSION_KEY);
    return savedEncounter ? JSON.parse(savedEncounter) : null;
  } catch {
    return null;
  }
};

