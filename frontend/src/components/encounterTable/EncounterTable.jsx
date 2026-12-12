import { useEffect, useMemo, useRef, useState } from "react";
import { rollD20, rollDice } from "../../rollDice";
import { Combatant } from "./Combatant";
import "./CombatantPopup.css";
import { createEncounterChannel, ENCOUNTER_SESSION_KEY } from "./encounterSync";

const DEFAULT_MAP_GRID = { columns: 12, rows: 8 };

/* Removed generated default maps. User-provided maps are discovered from src/assets/maps. */
/* const DEFAULT_MAPS = {
  forestTrail: { label: "Enchanted Forest", image: sceneSvg("#476448", `<path d="M0 660 C230 560 340 720 520 590 S850 470 1200 570 L1200 800 H0Z" fill="#8f7955" opacity=".85"/><path d="M0 660 C230 560 340 720 520 590 S850 470 1200 570" fill="none" stroke="#d5bd79" stroke-width="44" opacity=".8"/><g fill="#294d3a" stroke="#203a2d" stroke-width="8"><path d="M120 210 l55 -130 55 130 z M330 300 l65 -160 65 160 z M960 240 l60 -150 60 150 z M1080 500 l55 -135 55 135 z M180 520 l50 -130 50 130 z"/></g><g fill="#c6d47f" opacity=".55"><circle cx="160" cy="190" r="20"/><circle cx="390" cy="275" r="25"/><circle cx="1020" cy="215" r="22"/></g>`) },
  castleCourtyard: { label: "Castle Courtyard", image: sceneSvg("#8b8580", `<path d="M0 0H1200V800H0Z" fill="#aaa39b"/><path d="M0 0H1200M0 160H1200M0 320H1200M0 480H1200M0 640H1200M0 0V800M200 0V800M400 0V800M600 0V800M800 0V800M1000 0V800" stroke="#77716d" stroke-width="6" opacity=".7"/><path d="M190 170H1010V630H190Z" fill="none" stroke="#4d4b4a" stroke-width="28"/><path d="M500 170V630M700 170V630" stroke="#4d4b4a" stroke-width="20"/><circle cx="600" cy="400" r="85" fill="#557d83" stroke="#d3c09a" stroke-width="14"/><path d="M560 400h80M600 360v80" stroke="#d3c09a" stroke-width="10"/>`) },
  volcanicWastes: { label: "Volcanic Wastes", image: sceneSvg("#493536", `<path d="M0 0H1200V800H0Z" fill="#5b3833"/><path d="M80 0L260 190L180 390L420 540L330 800M520 0L430 180L650 330L570 570L820 800M1050 0L900 220L1010 430L850 610L940 800" fill="none" stroke="#e66a3d" stroke-width="24"/><path d="M80 0L260 190L180 390L420 540L330 800M520 0L430 180L650 330L570 570L820 800M1050 0L900 220L1010 430L850 610L940 800" fill="none" stroke="#ffc45b" stroke-width="7"/><circle cx="240" cy="240" r="75" fill="#30282e" stroke="#b6533c" stroke-width="18"/><circle cx="920" cy="470" r="110" fill="#30282e" stroke="#b6533c" stroke-width="18"/>`) },
  hauntedSwamp: { label: "Haunted Swamp", image: sceneSvg("#445b51", `<path d="M0 0H1200V800H0Z" fill="#4d6657"/><path d="M0 230 C240 100 380 360 620 210 S950 110 1200 260 V470 C920 350 730 530 480 390 S180 490 0 400Z" fill="#385a62" stroke="#82a29a" stroke-width="9"/><g stroke="#b2bd72" stroke-width="9"><path d="M120 680l20-130m-20 130l-55-100m55 100l65-95M1010 730l20-170m-20 170l-60-130m60 130l70-120"/></g><g fill="#172f2b"><circle cx="230" cy="160" r="75"/><circle cx="1030" cy="170" r="80"/><circle cx="780" cy="690" r="65"/></g><g fill="#d5c36c"><circle cx="205" cy="145" r="7"/><circle cx="1000" cy="150" r="7"/><circle cx="755" cy="680" r="7"/></g>`) },
  ruinedTemple: { label: "Ruined Temple", image: sceneSvg("#b39a70", `<path d="M0 0H1200V800H0Z" fill="#b9a477"/><path d="M80 130H1120V670H80Z" fill="none" stroke="#746550" stroke-width="28"/><path d="M200 130V670M400 130V670M600 130V670M800 130V670M1000 130V670M80 300H1120M80 500H1120" stroke="#8d7859" stroke-width="11"/><g fill="#655b4e" stroke="#493f37" stroke-width="8"><path d="M150 250l75-115 75 115v300h-150zM880 250l75-115 75 115v300H880z"/><path d="M510 570l90-160 90 160z"/></g><circle cx="600" cy="275" r="65" fill="#536d70" stroke="#d0bc7c" stroke-width="14"/>`) },
  iceCavern: { label: "Ice Cavern", image: sceneSvg("#7898a8", `<path d="M0 0H1200V800H0Z" fill="#7295a7"/><path d="M0 150L120 330L210 100L350 290L470 40L600 260L740 60L880 300L1030 80L1200 250V0H0Z" fill="#c8e0e4" opacity=".8"/><path d="M0 800L170 620L300 770L460 570L620 760L760 590L930 770L1080 610L1200 760V800Z" fill="#b4d2da"/><path d="M0 420 C250 350 330 520 570 430 S930 340 1200 450" fill="none" stroke="#dff5f2" stroke-width="34" opacity=".8"/><g fill="#e8ffff" opacity=".7"><path d="M160 480l40-120 40 120zM780 300l45-140 45 140zM1020 610l35-100 35 100z"/></g>`) }
}; */

const mapAssets = import.meta.glob("../../assets/maps/*.{png,jpg,jpeg,webp}", { eager: true, query: "?url", import: "default" });
const DEFAULT_MAPS = Object.fromEntries(Object.entries(mapAssets).map(([path, image]) => {
  const filename = path.split("/").pop().replace(/\.[^.]+$/, "");
  const label = filename.replace(/[-_]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
  return [filename, { label, image }];
}));
const isLivingCombatant = (combatant) => Number(combatant.encounter_hit_points) > 0;

const findLivingCombatantIndex = (combatants, startIndex, direction = 1) => {
  if (!combatants.some(isLivingCombatant)) return -1;
  for (let step = 1; step <= combatants.length; step += 1) {
    const index = (startIndex + (step * direction) + combatants.length) % combatants.length;
    if (isLivingCombatant(combatants[index])) return index;
  }
  return -1;
};

const normalizeCombatantPosition = (combatant, fallbackIndex = 0, grid = DEFAULT_MAP_GRID) => {
  const position = combatant.position;
  if (!position || !Number.isFinite(Number(position.x)) || !Number.isFinite(Number(position.y))) {
    combatant.position = {
      x: fallbackIndex % grid.columns,
      y: Math.floor(fallbackIndex / grid.columns) % grid.rows
    };
  }
  combatant.position.x = Math.max(0, Math.min(grid.columns - 1, combatant.position.x));
  combatant.position.y = Math.max(0, Math.min(grid.rows - 1, combatant.position.y));
  if (!Number.isFinite(Number(combatant.encounter_max_hit_points)) || combatant.encounter_max_hit_points <= 0) {
    combatant.encounter_max_hit_points = Number(combatant.encounter_hit_points) || Number(combatant.hit_points) || 0;
  }
  return combatant;
};

const squareGrid = (grid) => {
  const size = Math.max(4, Math.min(30, Number(grid?.columns) || Number(grid?.rows) || DEFAULT_MAP_GRID.columns));
  return { columns: size, rows: size };
};

const readEncounterSession = () => {
  try {
    const savedEncounter = sessionStorage.getItem(ENCOUNTER_SESSION_KEY);
    if (!savedEncounter) return null;

    const parsedEncounter = JSON.parse(savedEncounter);
    if (!Array.isArray(parsedEncounter.combatants)) return null;

    return {
      combatants: parsedEncounter.combatants.map((combatant, index) => normalizeCombatantPosition(Object.assign(new Combatant(), combatant), index, parsedEncounter.battleMapGrid || DEFAULT_MAP_GRID)),
      battleMapImage: typeof parsedEncounter.battleMapImage === "string" ? parsedEncounter.battleMapImage : "",
      battleMapDimensions: parsedEncounter.battleMapDimensions?.width > 0 && parsedEncounter.battleMapDimensions?.height > 0 ? parsedEncounter.battleMapDimensions : null,
      battleMapGrid: squareGrid(parsedEncounter.battleMapGrid),
      battleMapGridEnabled: parsedEncounter.battleMapGridEnabled !== false,
      battleMapTokenSize: parsedEncounter.battleMapTokenSize > 0 ? parsedEncounter.battleMapTokenSize : 48,
      battleMapPreset: DEFAULT_MAPS[parsedEncounter.battleMapPreset] ? parsedEncounter.battleMapPreset : (parsedEncounter.battleMapImage ? "custom" : "none"),
      fogOfWarEnabled: parsedEncounter.fogOfWarEnabled === true,
      revealedFogAreas: Array.isArray(parsedEncounter.revealedFogAreas) ? parsedEncounter.revealedFogAreas : [],
      fogRevealedAll: parsedEncounter.fogRevealedAll === true,
      currentCombatantIndex: Number.isInteger(parsedEncounter.currentCombatantIndex) ? parsedEncounter.currentCombatantIndex : -1,
      round: Number.isInteger(parsedEncounter.round) ? parsedEncounter.round : 0,
      encounterStarted: parsedEncounter.encounterStarted === true
    };
  } catch {
    sessionStorage.removeItem(ENCOUNTER_SESSION_KEY);
    return null;
  }
};

const EncounterTable = () => {
  const [initialEncounter] = useState(readEncounterSession);
  const [combatants, setCombatants] = useState(() => initialEncounter?.combatants ?? []);
  const [battleMapImage, setBattleMapImage] = useState(() => initialEncounter?.battleMapImage ?? "");
  const [battleMapDimensions, setBattleMapDimensions] = useState(() => initialEncounter?.battleMapDimensions ?? null);
  const [battleMapGrid, setBattleMapGrid] = useState(() => initialEncounter?.battleMapGrid ?? DEFAULT_MAP_GRID);
  const [battleMapGridEnabled, setBattleMapGridEnabled] = useState(() => initialEncounter?.battleMapGridEnabled ?? true);
  const [battleMapTokenSize, setBattleMapTokenSize] = useState(() => initialEncounter?.battleMapTokenSize ?? 48);
  const [battleMapPreset, setBattleMapPreset] = useState(() => initialEncounter?.battleMapPreset ?? (initialEncounter?.battleMapImage ? "custom" : "none"));
  const [fogOfWarEnabled, setFogOfWarEnabled] = useState(() => initialEncounter?.fogOfWarEnabled ?? false);
  const [revealedFogAreas, setRevealedFogAreas] = useState(() => initialEncounter?.revealedFogAreas ?? []);
  const [fogRevealedAll, setFogRevealedAll] = useState(() => initialEncounter?.fogRevealedAll ?? false);
  const [fogEraserEnabled, setFogEraserEnabled] = useState(false);
  const [fogBrushDiameter, setFogBrushDiameter] = useState(3);
  const [fogBrushPosition, setFogBrushPosition] = useState(null);
  const [userInput, setUserInput] = useState("");
  const [allMonsters, setAllMonsters] = useState([]);
  const [currentCombatantIndex, setCurrentCombatantIndex] = useState(() => initialEncounter?.currentCombatantIndex ?? -1);
  const [round, setRound] = useState(() => initialEncounter?.round ?? 0);
  const [encounterStarted, setEncounterStarted] = useState(() => initialEncounter?.encounterStarted ?? false);
  const [selectedCombatant, setSelectedCombatant] = useState(null);
  const [showPopup, setShowPopup] = useState(false);
  const [isLoadingMonsters, setIsLoadingMonsters] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const fileInputRef = useRef(null);
  const mapImageInputRef = useRef(null);
  const battleMapRef = useRef(null);
  const playerWindowRef = useRef(null);
  const [draggingFreeCombatantId, setDraggingFreeCombatantId] = useState(null);
  const draggedCombatantId = useRef(null);

  useEffect(() => {
    sessionStorage.setItem(ENCOUNTER_SESSION_KEY, JSON.stringify({
      combatants,
      battleMapImage,
      battleMapDimensions,
      battleMapGrid,
      battleMapGridEnabled,
      battleMapTokenSize,
      battleMapPreset,
      fogOfWarEnabled,
      revealedFogAreas,
      fogRevealedAll,
      currentCombatantIndex,
      round,
      encounterStarted
    }));
    const state = { combatants, battleMapImage, battleMapDimensions, battleMapGrid, battleMapGridEnabled, battleMapTokenSize, battleMapPreset, fogOfWarEnabled, revealedFogAreas, fogRevealedAll, currentCombatantIndex, round, encounterStarted };
    const channel = createEncounterChannel();
    channel?.postMessage({ type: "encounter-state", state });
    channel?.close();
    playerWindowRef.current?.postMessage({ type: "encounter-state", state }, window.location.origin);
  }, [combatants, battleMapImage, battleMapDimensions, battleMapGrid, battleMapGridEnabled, battleMapTokenSize, battleMapPreset, fogOfWarEnabled, revealedFogAreas, fogRevealedAll, currentCombatantIndex, round, encounterStarted]);

  useEffect(() => {
    const channel = createEncounterChannel();
    if (!channel) return undefined;
    channel.onmessage = (event) => {
      if (event.data?.type === "request-encounter-state") channel.postMessage({ type: "encounter-state", state: { combatants, battleMapImage, battleMapDimensions, battleMapGrid, battleMapGridEnabled, battleMapTokenSize, battleMapPreset, fogOfWarEnabled, revealedFogAreas, fogRevealedAll, currentCombatantIndex, round, encounterStarted } });
    };
    const handlePlayerRequest = (event) => {
      if (event.origin !== window.location.origin || event.data?.type !== "request-encounter-state") return;
      event.source?.postMessage({ type: "encounter-state", state: { combatants, battleMapImage, battleMapDimensions, battleMapGrid, battleMapGridEnabled, battleMapTokenSize, battleMapPreset, fogOfWarEnabled, revealedFogAreas, fogRevealedAll, currentCombatantIndex, round, encounterStarted } }, event.origin);
    };
    window.addEventListener("message", handlePlayerRequest);
    return () => { channel.close(); window.removeEventListener("message", handlePlayerRequest); };
  }, [combatants, battleMapImage, battleMapDimensions, battleMapGrid, battleMapGridEnabled, battleMapTokenSize, battleMapPreset, fogOfWarEnabled, revealedFogAreas, fogRevealedAll, currentCombatantIndex, round, encounterStarted]);

  useEffect(() => {
    if (!battleMapImage || battleMapDimensions) return;
    const image = new Image();
    image.onload = () => setBattleMapDimensions({ width: image.naturalWidth, height: image.naturalHeight });
    image.src = battleMapImage;
  }, [battleMapImage, battleMapDimensions]);

  useEffect(() => {
    const fetchMonsters = async () => {
      try {
        const response = await fetch("https://www.dnd5eapi.co/api/2014/monsters");
        if (!response.ok) throw new Error("Monster library unavailable");
        const data = await response.json();
        setAllMonsters(data.results.map((monster) => ({ name: monster.name, index: monster.index })));
      } catch {
        setErrorMessage("Could not load the monster library. Check your internet connection.");
      } finally {
        setIsLoadingMonsters(false);
      }
    };
    fetchMonsters();
  }, []);

  const filteredMonsters = useMemo(() => {
    if (!userInput.trim()) return [];
    return allMonsters.filter((monster) => monster.name.toLowerCase().includes(userInput.toLowerCase())).slice(0, 8);
  }, [userInput, allMonsters]);

  const addCombatant = async (combatantName = userInput) => {
    const requestedCombatant = allMonsters.find((monster) => monster.name.toLowerCase() === combatantName.trim().toLowerCase());
    if (!requestedCombatant) {
      setErrorMessage("Choose a monster from the suggestions before adding it.");
      return;
    }

    setErrorMessage("");
    const combatant = await Combatant.create(requestedCombatant.index);
    combatant.encounter_initiative = rollD20();
    combatant.encounter_name = combatant.name || requestedCombatant.name;
    combatant.encounter_hit_points = combatant.hit_points_roll ? rollDice(combatant.hit_points_roll) : combatant.hit_points;
    combatant.encounter_max_hit_points = combatant.encounter_hit_points;
    combatant.encounter_armor_class = combatant.armor_class.length > 0 ? combatant.armor_class[0].value : 0;
    combatant.position = {
      x: combatants.length % battleMapGrid.columns,
      y: Math.floor(combatants.length / battleMapGrid.columns) % battleMapGrid.rows
    };
    setCombatants((current) => [...current, combatant]);
    setUserInput("");
  };

  const updateCombatantValue = (encounterId, field, newValue) => {
    if (["encounter_initiative", "encounter_hit_points", "encounter_armor_class"].includes(field) && newValue !== "" && Number.isNaN(Number(newValue))) return;
    setCombatants((current) => current.map((combatant) => {
      if (combatant.encounter_id !== encounterId) return combatant;
      const updated = Object.assign(new Combatant(), combatant);
      updated[field] = field === "encounter_name" ? newValue : Number(newValue);
      return updated;
    }));
  };

  const removeCombatant = (id) => {
    setCombatants((current) => current.filter((combatant) => combatant.encounter_id !== id));
    setCurrentCombatantIndex((currentIndex) => currentIndex > combatants.findIndex((combatant) => combatant.encounter_id === id) ? currentIndex - 1 : currentIndex);
  };

  const startEncounter = () => {
    const orderedCombatants = [...combatants].sort((a, b) => Number(b.encounter_initiative) - Number(a.encounter_initiative));
    const firstLivingIndex = findLivingCombatantIndex(orderedCombatants, -1);
    setCombatants(orderedCombatants);
    setCurrentCombatantIndex(firstLivingIndex);
    setRound(1);
    setEncounterStarted(firstLivingIndex !== -1);
  };

  const nextCombatant = () => {
    if (!combatants.length || !combatants.some(isLivingCombatant)) return;
    const nextIndex = findLivingCombatantIndex(combatants, currentCombatantIndex);
    if (nextIndex <= currentCombatantIndex) setRound((currentRound) => currentRound + 1);
    setCurrentCombatantIndex(nextIndex);
  };

  const previousCombatant = () => {
    if (!combatants.length || !combatants.some(isLivingCombatant)) return;
    setCurrentCombatantIndex(findLivingCombatantIndex(combatants, currentCombatantIndex, -1));
  };

  const clearEncounter = () => {
    setCombatants([]);
    setCurrentCombatantIndex(-1);
    setRound(0);
    setEncounterStarted(false);
  };

  const moveCombatant = (encounterId, x, y) => {
    setCombatants((current) => current.map((combatant) => {
      if (combatant.encounter_id !== encounterId) return combatant;
      const updated = Object.assign(new Combatant(), combatant);
      updated.position = { x, y };
      return updated;
    }));
  };

  const handleMapDrop = (event, x, y) => {
    event.preventDefault();
    const encounterId = event.dataTransfer.getData("text/plain") || draggedCombatantId.current;
    if (encounterId) moveCombatant(encounterId, x, y);
    draggedCombatantId.current = null;
  };

  const updateMapGrid = (value) => {
    const nextValue = Math.max(4, Math.min(30, Number(value) || 4));
    const nextGrid = { columns: nextValue, rows: nextValue };
    setBattleMapGrid(nextGrid);
    setCombatants((current) => current.map((combatant, index) => normalizeCombatantPosition(Object.assign(new Combatant(), combatant), index, nextGrid)));
  };

  const moveCombatantFreely = (event) => {
    if (!draggingFreeCombatantId || !battleMapRef.current) return;
    const bounds = battleMapRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(battleMapGrid.columns - 1, ((event.clientX - bounds.left) / bounds.width) * battleMapGrid.columns - 0.5));
    const y = Math.max(0, Math.min(battleMapGrid.rows - 1, ((event.clientY - bounds.top) / bounds.height) * battleMapGrid.rows - 0.5));
    moveCombatant(draggingFreeCombatantId, x, y);
  };

  const toggleBattleMapGrid = (enabled) => {
    setBattleMapGridEnabled(enabled);
    if (enabled) {
      setCombatants((current) => current.map((combatant) => {
        const updated = Object.assign(new Combatant(), combatant);
        updated.position = { x: Math.round(updated.position.x), y: Math.round(updated.position.y) };
        return normalizeCombatantPosition(updated, 0, battleMapGrid);
      }));
    }
  };

  const revealMapAt = (x, y) => {
    setFogRevealedAll(false);
    setRevealedFogAreas((current) => [...current, { x, y, radius: Number(fogBrushDiameter) / 200 }]);
  };

  const updateFogBrush = (event, reveal = false) => {
    if (!battleMapRef.current) return;
    const bounds = battleMapRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
    setFogBrushPosition({ x, y });
    if (reveal) revealMapAt(x, y);
  };

  const handleMapPointerMove = (event) => {
    moveCombatantFreely(event);
    if (fogEraserEnabled) updateFogBrush(event, event.buttons === 1);
  };

  const revealAllMap = () => { setFogRevealedAll(true); setRevealedFogAreas([]); };
  const hideAllMap = () => { setFogRevealedAll(false); setRevealedFogAreas([]); };

  const openPlayerView = () => { playerWindowRef.current = window.open(`${window.location.origin}/player`, "dungeon-master-player-view", "popup,width=1400,height=900"); };

  const saveEncounter = () => {
    const blob = new Blob([JSON.stringify({ battleMapImage, battleMapDimensions, battleMapGrid, battleMapGridEnabled, battleMapTokenSize, battleMapPreset, fogOfWarEnabled, revealedFogAreas, fogRevealedAll, combatants }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "combatants.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleBattleMapImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const image = new Image();
      image.onload = () => {
        setBattleMapImage(reader.result);
        setBattleMapDimensions({ width: image.naturalWidth, height: image.naturalHeight });
        setBattleMapPreset("custom");
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const selectDefaultMap = (mapKey) => {
    const selectedMap = DEFAULT_MAPS[mapKey];
    if (!selectedMap) {
      setBattleMapImage("");
      setBattleMapDimensions(null);
      setBattleMapPreset("none");
      return;
    }
    setBattleMapImage(selectedMap.image);
    setBattleMapDimensions({ width: 1200, height: 800 });
    setBattleMapPreset(mapKey);
  };

  const loadEncounter = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (loadEvent) => {
      try {
        const parsedEncounter = JSON.parse(loadEvent.target.result);
        const loadedCombatants = Array.isArray(parsedEncounter) ? parsedEncounter : parsedEncounter.combatants;
        if (!Array.isArray(loadedCombatants)) throw new Error("The file must contain a combatant array.");
        const restoredCombatants = await Promise.all(loadedCombatants.map(async (combatantData) => {
          const combatant = Object.assign(new Combatant(), combatantData);
          const monsterName = combatant.name || combatant.encounter_name;
          const monsterIndex = combatant.index || allMonsters.find((monster) => monster.name.toLowerCase() === monsterName?.toLowerCase())?.index;

          if (!combatant.image && monsterIndex) {
            const fetchedCombatant = await Combatant.create(monsterIndex);
            combatant.image = fetchedCombatant.image;
            combatant.index = monsterIndex;
          }

          return combatant;
        }));
        const loadedGrid = Array.isArray(parsedEncounter) ? DEFAULT_MAP_GRID : squareGrid(parsedEncounter.battleMapGrid);
        setCombatants(restoredCombatants.map((combatant, index) => normalizeCombatantPosition(combatant, index, loadedGrid)));
        setBattleMapImage(Array.isArray(parsedEncounter) ? "" : (parsedEncounter.battleMapImage || ""));
        setBattleMapDimensions(Array.isArray(parsedEncounter) ? null : (parsedEncounter.battleMapDimensions || null));
        setBattleMapGrid(loadedGrid);
        setBattleMapGridEnabled(Array.isArray(parsedEncounter) ? true : parsedEncounter.battleMapGridEnabled !== false);
        setBattleMapTokenSize(Array.isArray(parsedEncounter) ? 48 : (parsedEncounter.battleMapTokenSize || 48));
        setBattleMapPreset(Array.isArray(parsedEncounter) ? "custom" : (DEFAULT_MAPS[parsedEncounter.battleMapPreset] ? parsedEncounter.battleMapPreset : (parsedEncounter.battleMapImage ? "custom" : "none")));
        setFogOfWarEnabled(Array.isArray(parsedEncounter) ? false : parsedEncounter.fogOfWarEnabled === true);
        setRevealedFogAreas(Array.isArray(parsedEncounter) ? [] : (Array.isArray(parsedEncounter.revealedFogAreas) ? parsedEncounter.revealedFogAreas : []));
        setFogRevealedAll(Array.isArray(parsedEncounter) ? false : parsedEncounter.fogRevealedAll === true);
        setCurrentCombatantIndex(-1);
        setEncounterStarted(false);
        setRound(0);
        setErrorMessage("");
      } catch (error) {
        setErrorMessage(`Could not load encounter: ${error.message}`);
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  const showCombatantDetails = (combatant) => {
    setSelectedCombatant(combatant);
    setShowPopup(true);
  };

  const currentCombatant = combatants[currentCombatantIndex];

  return (
    <main className="encounter-page">
      <section className="encounter-hero">
        <div>
          <div className="eyebrow">Encounter workspace</div>
          <h1>Initiative tracker</h1>
          <p>Build the turn order, keep hit points visible, and run combat without losing the story flow.</p>
        </div>
        <div className="encounter-hero-actions">
          <button className="secondary-action" onClick={openPlayerView}>Player View</button>
          <button className="secondary-action" onClick={saveEncounter} disabled={!combatants.length}>↓ Save</button>
          <button className="secondary-action" onClick={() => fileInputRef.current?.click()}>↑ Load</button>
          <input ref={fileInputRef} className="hidden-file-input" type="file" accept="application/json" onChange={loadEncounter} />
        </div>
      </section>

      <section className="encounter-summary">
        <div><span className="stat-label">Combatants</span><strong>{combatants.length}</strong></div>
        <div><span className="stat-label">Round</span><strong>{round || "—"}</strong></div>
        <div><span className="stat-label">Current turn</span><strong className="current-turn">{currentCombatant?.encounter_name || "Not started"}</strong></div>
        <div><span className="stat-label">Status</span><strong className={encounterStarted ? "live-status" : "ready-status"}>{encounterStarted ? "In progress" : "Ready"}</strong></div>
      </section>

      <section className="add-combatant-card">
        <div><span className="eyebrow">Add to initiative</span><h2>Bring a creature into the fight</h2></div>
        <div className="monster-search">
          <div className="search-input-wrap"><input value={userInput} onChange={(event) => setUserInput(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addCombatant()} placeholder={isLoadingMonsters ? "Loading monster library..." : "Search monsters"} disabled={isLoadingMonsters} /><span>⌕</span></div>
          <button className="primary-action" onClick={() => addCombatant()} disabled={isLoadingMonsters || !userInput.trim()}>Add creature</button>
          {filteredMonsters.length > 0 && <div className="monster-suggestions">{filteredMonsters.map((monster) => <button key={monster.index} onClick={() => { setUserInput(monster.name); addCombatant(monster.name); }}>{monster.name}</button>)}</div>}
        </div>
      </section>

      {errorMessage && <div className="encounter-alert">{errorMessage}</div>}

      <section className="initiative-panel">
        <div className="panel-heading"><div><span className="eyebrow">Turn order</span><h2>{combatants.length ? "Combatants" : "No combatants yet"}</h2></div><div className="panel-actions"><button className="text-action" onClick={startEncounter} disabled={!combatants.length}>↻ Roll &amp; start</button><button className="text-action danger-action" onClick={clearEncounter} disabled={!combatants.length}>Clear all</button></div></div>
        {combatants.length > 0 ? <div className="combatant-list">{combatants.map((combatant, index) => {
          const hitPoints = Number(combatant.encounter_hit_points) || 0;
          const maxHitPoints = Number(combatant.encounter_max_hit_points) || Number(combatant.hit_points) || hitPoints || 1;
          const healthPercent = Math.max(0, Math.min(100, (hitPoints / maxHitPoints) * 100));
          return <article className={`combatant-row ${index === currentCombatantIndex ? "active-turn" : ""} ${hitPoints <= 0 ? "defeated-combatant" : ""}`} key={combatant.encounter_id}>
            <div className="turn-marker">{index === currentCombatantIndex ? "▶" : String(index + 1).padStart(2, "0")}</div>
            <div className="combatant-identity"><strong>{combatant.encounter_name}</strong><small>{combatant.type || "Creature"} · {combatant.challenge_rating ? `CR ${combatant.challenge_rating}` : "Custom"}</small></div>
            <label className="combatant-field"><span>Init</span><input type="number" value={combatant.encounter_initiative} onChange={(event) => updateCombatantValue(combatant.encounter_id, "encounter_initiative", event.target.value)} /></label>
            <label className="combatant-field health-field"><span>HP</span><input type="number" value={combatant.encounter_hit_points} onChange={(event) => updateCombatantValue(combatant.encounter_id, "encounter_hit_points", event.target.value)} /><i style={{ width: `${healthPercent}%` }} /></label>
            <label className="combatant-field"><span>AC</span><input type="number" value={combatant.encounter_armor_class} onChange={(event) => updateCombatantValue(combatant.encounter_id, "encounter_armor_class", event.target.value)} /></label>
            <div className="row-actions"><button onClick={() => showCombatantDetails(combatant)}>Details</button><button className="remove-action" onClick={() => removeCombatant(combatant.encounter_id)} aria-label={`Remove ${combatant.encounter_name}`}>×</button></div>
          </article>;
        })}</div> : <div className="empty-encounter"><span>✦</span><p>Add a monster above to start building your initiative order.</p></div>}
      </section>

      <section className="battle-map-panel">
        <div className="panel-heading">
          <div><span className="eyebrow">Tactical view</span><h2>Battle map</h2></div>
          <div className="map-actions"><span className="map-help">{battleMapGridEnabled ? "Square cells with adjustable detail" : "Tokens move freely across the map"}</span><label className="map-select-control">Terrain <select value={battleMapPreset} onChange={(event) => event.target.value === "custom" ? mapImageInputRef.current?.click() : selectDefaultMap(event.target.value)}><option value="none">No map</option>{Object.entries(DEFAULT_MAPS).map(([key, map]) => <option key={key} value={key}>{map.label}</option>)}<option value="custom">Custom image</option></select></label><label className="map-toggle"><input type="checkbox" checked={battleMapGridEnabled} onChange={(event) => toggleBattleMapGrid(event.target.checked)} /><span>{battleMapGridEnabled ? "Snap to grid" : "Free placement"}</span></label>{!battleMapGridEnabled && <label className="map-token-size-control">Token size <input type="range" min="24" max="96" step="2" value={battleMapTokenSize} onChange={(event) => setBattleMapTokenSize(Number(event.target.value))} /><output>{battleMapTokenSize}px</output></label>}{battleMapGridEnabled && <label className="map-size-control">Grid detail <input type="number" min="4" max="30" value={battleMapGrid.columns} onChange={(event) => updateMapGrid(event.target.value)} /><output>{battleMapGrid.columns} × {battleMapGrid.rows}</output></label>}{battleMapPreset !== "none" && <button className="text-action" onClick={() => mapImageInputRef.current?.click()}>{battleMapImage ? "Replace map image" : "Add map image"}</button>}{battleMapImage && <button className="text-action danger-action" onClick={() => { setBattleMapImage(""); setBattleMapDimensions(null); setBattleMapPreset("none"); }}>Remove image</button>}<input ref={mapImageInputRef} className="hidden-file-input" type="file" accept="image/*" onChange={handleBattleMapImage} /></div>
          <div className="fog-controls"><label className="map-toggle"><input type="checkbox" checked={fogOfWarEnabled} onChange={(event) => { setFogOfWarEnabled(event.target.checked); if (!event.target.checked) setFogEraserEnabled(false); }} /><span>Fog of war for players</span></label>{fogOfWarEnabled && <><button className={`text-action ${fogEraserEnabled ? "fog-edit-active" : ""}`} onClick={() => setFogEraserEnabled((current) => !current)}>{fogEraserEnabled ? "Stop revealing" : "Reveal areas"}</button><label className="fog-brush-control">Brush diameter <input type="number" min="2" max="60" value={fogBrushDiameter} onChange={(event) => setFogBrushDiameter(Math.max(2, Math.min(60, Number(event.target.value) || 2)))} /><span>% of map</span></label><button className="text-action" onClick={revealAllMap}>Reveal all</button><button className="text-action danger-action" onClick={hideAllMap}>Hide all</button></>}</div>
        </div>
        <div ref={battleMapRef} className={`battle-map ${battleMapImage ? "has-map-image" : ""} ${battleMapGridEnabled ? "" : "no-map-grid"} ${fogEraserEnabled ? "fog-eraser-active" : ""}`} style={{ gridTemplateColumns: `repeat(${battleMapGrid.columns}, 1fr)`, aspectRatio: battleMapGridEnabled ? "1 / 1" : (battleMapDimensions ? `${battleMapDimensions.width} / ${battleMapDimensions.height}` : "3 / 2"), ...(battleMapImage ? { backgroundImage: `linear-gradient(#211c2b22, #211c2b22), url("${battleMapImage}")`, backgroundSize: battleMapGridEnabled || battleMapPreset === "custom" ? "contain" : "cover", backgroundRepeat: "no-repeat", backgroundColor: "#d8d0c4" } : {}) }} onDragOver={(event) => event.preventDefault()} onPointerDown={(event) => fogEraserEnabled && updateFogBrush(event, true)} onPointerMove={handleMapPointerMove} onPointerLeave={() => setFogBrushPosition(null)} onPointerUp={() => setDraggingFreeCombatantId(null)}>
          {fogEraserEnabled && fogBrushPosition && <div className="fog-brush-preview" style={{ left: `${fogBrushPosition.x * 100}%`, top: `${fogBrushPosition.y * 100}%`, width: `${fogBrushDiameter}%` }} />}
          {Array.from({ length: battleMapGrid.columns * battleMapGrid.rows }, (_, cellIndex) => {
            const x = cellIndex % battleMapGrid.columns;
            const y = Math.floor(cellIndex / battleMapGrid.columns);
            const occupants = combatants.filter((combatant) => combatant.position?.x === x && combatant.position?.y === y);
            return <div className="map-cell" key={`cell-${x}-${y}`} onDragOver={(event) => event.preventDefault()} onDrop={(event) => handleMapDrop(event, x, y)} aria-label={`Map square ${x + 1}, ${y + 1}`}>
              {battleMapGridEnabled && occupants.map((combatant) => <div style={{ "--token-size": `${battleMapTokenSize}px` }} className={`map-token ${combatant.encounter_id === currentCombatant?.encounter_id ? "active-token" : ""} ${Number(combatant.encounter_hit_points) <= 0 ? "defeated-combatant" : ""}`} key={combatant.encounter_id} draggable role="button" tabIndex="0" onKeyDown={(event) => event.key === "Enter" && showCombatantDetails(combatant)} onDragStart={(event) => { draggedCombatantId.current = combatant.encounter_id; event.dataTransfer.setData("text/plain", combatant.encounter_id); }} onDragEnd={() => { draggedCombatantId.current = null; }} title={`Move ${combatant.encounter_name}`} aria-label={`Move ${combatant.encounter_name}, ${combatant.encounter_hit_points} of ${combatant.encounter_max_hit_points} hit points`}>
                {combatant.getImageUrl() ? <img className="map-token-image" src={combatant.getImageUrl()} alt="" /> : <span>{combatant.encounter_name?.slice(0, 2).toUpperCase() || "??"}</span>}
                <span className="map-token-tooltip"><strong>{combatant.encounter_name}</strong><span>AC {combatant.encounter_armor_class} · {combatant.encounter_hit_points} / {combatant.encounter_max_hit_points} HP</span><label>HP <input type="number" value={combatant.encounter_hit_points} onChange={(event) => updateCombatantValue(combatant.encounter_id, "encounter_hit_points", event.target.value)} onClick={(event) => event.stopPropagation()} onPointerDown={(event) => event.stopPropagation()} /></label><button onClick={(event) => { event.stopPropagation(); showCombatantDetails(combatant); }} onPointerDown={(event) => event.stopPropagation()}>View details</button></span>
              </div>)}
            </div>;
          })}
          {!battleMapGridEnabled && <div className="free-token-layer">{combatants.map((combatant) => <div className={`map-token free-map-token ${combatant.encounter_id === currentCombatant?.encounter_id ? "active-token" : ""} ${Number(combatant.encounter_hit_points) <= 0 ? "defeated-combatant" : ""}`} key={combatant.encounter_id} style={{ "--token-size": `${battleMapTokenSize}px`, left: `${((combatant.position.x + 0.5) / battleMapGrid.columns) * 100}%`, top: `${((combatant.position.y + 0.5) / battleMapGrid.rows) * 100}%` }} onPointerDown={(event) => { event.preventDefault(); setDraggingFreeCombatantId(combatant.encounter_id); }} role="button" tabIndex="0" onKeyDown={(event) => event.key === "Enter" && showCombatantDetails(combatant)} title={`Move ${combatant.encounter_name}`} aria-label={`Move ${combatant.encounter_name}, ${combatant.encounter_hit_points} of ${combatant.encounter_max_hit_points} hit points`}>{combatant.getImageUrl() ? <img className="map-token-image" src={combatant.getImageUrl()} alt="" /> : <span>{combatant.encounter_name?.slice(0, 2).toUpperCase() || "??"}</span>}<span className="map-token-tooltip"><strong>{combatant.encounter_name}</strong><span>AC {combatant.encounter_armor_class} · {combatant.encounter_hit_points} / {combatant.encounter_max_hit_points} HP</span><label>HP <input type="number" value={combatant.encounter_hit_points} onChange={(event) => updateCombatantValue(combatant.encounter_id, "encounter_hit_points", event.target.value)} onClick={(event) => event.stopPropagation()} onPointerDown={(event) => event.stopPropagation()} /></label><button onClick={(event) => { event.stopPropagation(); showCombatantDetails(combatant); }} onPointerDown={(event) => event.stopPropagation()}>View details</button></span></div>)}</div>}
        </div>
        <div className="map-legend"><span><i className="legend-current" /> Current turn</span><span><i className="legend-token" /> Combatant</span><span>{combatants.length} token{combatants.length === 1 ? "" : "s"} on map</span></div>
      </section>

      <section className="encounter-controls"><button className="secondary-action" onClick={previousCombatant} disabled={!encounterStarted}>← Previous</button><button className="primary-action" onClick={encounterStarted ? nextCombatant : startEncounter} disabled={!combatants.length}>{encounterStarted ? "Next turn →" : "Start encounter"}</button><button className="secondary-action" onClick={nextCombatant} disabled={!encounterStarted}>Skip →</button></section>

      {showPopup && selectedCombatant && <div className="popup-overlay" onClick={() => setShowPopup(false)}><div className="popup-content" onClick={(event) => event.stopPropagation()}><button className="close-btn" onClick={() => setShowPopup(false)}>×</button>{selectedCombatant.getCombatantCard()}</div></div>}
    </main>
  );
};

export default EncounterTable;
