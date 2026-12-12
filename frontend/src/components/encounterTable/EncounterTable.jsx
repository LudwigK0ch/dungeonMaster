import { useEffect, useMemo, useRef, useState } from "react";
import { rollD20, rollDice } from "../../rollDice";
import { Combatant } from "./Combatant";
import "./CombatantPopup.css";

const ENCOUNTER_SESSION_KEY = "dungeon-master-current-encounter";
const DEFAULT_MAP_GRID = { columns: 12, rows: 8 };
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
      battleMapGrid: parsedEncounter.battleMapGrid?.columns > 0 && parsedEncounter.battleMapGrid?.rows > 0 ? parsedEncounter.battleMapGrid : DEFAULT_MAP_GRID,
      battleMapGridEnabled: parsedEncounter.battleMapGridEnabled !== false,
      battleMapTokenSize: parsedEncounter.battleMapTokenSize > 0 ? parsedEncounter.battleMapTokenSize : 48,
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
      currentCombatantIndex,
      round,
      encounterStarted
    }));
  }, [combatants, battleMapImage, battleMapDimensions, battleMapGrid, battleMapGridEnabled, battleMapTokenSize, currentCombatantIndex, round, encounterStarted]);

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

  const updateMapGrid = (dimension, value) => {
    const nextValue = Math.max(4, Math.min(30, Number(value) || 4));
    const nextGrid = { ...battleMapGrid, [dimension]: nextValue };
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

  const saveEncounter = () => {
    const blob = new Blob([JSON.stringify({ battleMapImage, combatants }, null, 2)], { type: "application/json" });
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
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
    event.target.value = "";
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
        const loadedGrid = Array.isArray(parsedEncounter) ? DEFAULT_MAP_GRID : (parsedEncounter.battleMapGrid || DEFAULT_MAP_GRID);
        setCombatants(restoredCombatants.map((combatant, index) => normalizeCombatantPosition(combatant, index, loadedGrid)));
        setBattleMapImage(Array.isArray(parsedEncounter) ? "" : (parsedEncounter.battleMapImage || ""));
        setBattleMapDimensions(Array.isArray(parsedEncounter) ? null : (parsedEncounter.battleMapDimensions || null));
        setBattleMapGrid(loadedGrid);
        setBattleMapGridEnabled(Array.isArray(parsedEncounter) ? true : parsedEncounter.battleMapGridEnabled !== false);
        setBattleMapTokenSize(Array.isArray(parsedEncounter) ? 48 : (parsedEncounter.battleMapTokenSize || 48));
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
          <div className="map-actions"><span className="map-help">{battleMapGridEnabled ? "Tokens snap to map squares" : "Tokens move freely across the map"}</span><label className="map-toggle"><input type="checkbox" checked={battleMapGridEnabled} onChange={(event) => toggleBattleMapGrid(event.target.checked)} /><span>{battleMapGridEnabled ? "Snap to grid" : "Free placement"}</span></label>{!battleMapGridEnabled && <label className="map-token-size-control">Token size <input type="range" min="24" max="96" step="2" value={battleMapTokenSize} onChange={(event) => setBattleMapTokenSize(Number(event.target.value))} /><output>{battleMapTokenSize}px</output></label>}{battleMapGridEnabled && <><label className="map-size-control">Columns <input type="number" min="4" max="30" value={battleMapGrid.columns} onChange={(event) => updateMapGrid("columns", event.target.value)} /></label><label className="map-size-control">Rows <input type="number" min="4" max="30" value={battleMapGrid.rows} onChange={(event) => updateMapGrid("rows", event.target.value)} /></label></>}<button className="text-action" onClick={() => mapImageInputRef.current?.click()}>{battleMapImage ? "Replace map image" : "Add map image"}</button>{battleMapImage && <button className="text-action danger-action" onClick={() => { setBattleMapImage(""); setBattleMapDimensions(null); }}>Remove image</button>}<input ref={mapImageInputRef} className="hidden-file-input" type="file" accept="image/*" onChange={handleBattleMapImage} /></div>
        </div>
        <div ref={battleMapRef} className={`battle-map ${battleMapImage ? "has-map-image" : ""} ${battleMapGridEnabled ? "" : "no-map-grid"}`} style={{ gridTemplateColumns: `repeat(${battleMapGrid.columns}, 1fr)`, aspectRatio: battleMapDimensions ? `${battleMapDimensions.width} / ${battleMapDimensions.height}` : "3 / 2", ...(battleMapImage ? { backgroundImage: `linear-gradient(#211c2b22, #211c2b22), url("${battleMapImage}")` } : {}) }} onDragOver={(event) => event.preventDefault()} onPointerMove={moveCombatantFreely} onPointerUp={() => setDraggingFreeCombatantId(null)}>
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
