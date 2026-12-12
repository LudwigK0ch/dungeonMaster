import { useEffect, useMemo, useRef, useState } from "react";
import { rollD20, rollDice } from "../../rollDice";
import { Combatant } from "./Combatant";
import "./CombatantPopup.css";

const ENCOUNTER_SESSION_KEY = "dungeon-master-current-encounter";

const readEncounterSession = () => {
  try {
    const savedEncounter = sessionStorage.getItem(ENCOUNTER_SESSION_KEY);
    if (!savedEncounter) return null;

    const parsedEncounter = JSON.parse(savedEncounter);
    if (!Array.isArray(parsedEncounter.combatants)) return null;

    return {
      combatants: parsedEncounter.combatants.map((combatant) => Object.assign(new Combatant(), combatant)),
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

  useEffect(() => {
    sessionStorage.setItem(ENCOUNTER_SESSION_KEY, JSON.stringify({
      combatants,
      currentCombatantIndex,
      round,
      encounterStarted
    }));
  }, [combatants, currentCombatantIndex, round, encounterStarted]);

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
    combatant.encounter_armor_class = combatant.armor_class.length > 0 ? combatant.armor_class[0].value : 0;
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
    setCombatants((current) => [...current].sort((a, b) => Number(b.encounter_initiative) - Number(a.encounter_initiative)));
    setCurrentCombatantIndex(0);
    setRound(1);
    setEncounterStarted(true);
  };

  const nextCombatant = () => {
    if (!combatants.length) return;
    const nextIndex = (currentCombatantIndex + 1) % combatants.length;
    if (nextIndex === 0) setRound((currentRound) => currentRound + 1);
    setCurrentCombatantIndex(nextIndex);
  };

  const previousCombatant = () => {
    if (!combatants.length) return;
    setCurrentCombatantIndex((currentIndex) => currentIndex <= 0 ? combatants.length - 1 : currentIndex - 1);
  };

  const clearEncounter = () => {
    setCombatants([]);
    setCurrentCombatantIndex(-1);
    setRound(0);
    setEncounterStarted(false);
  };

  const saveEncounter = () => {
    const blob = new Blob([JSON.stringify(combatants, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "combatants.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const loadEncounter = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (loadEvent) => {
      try {
        const loadedCombatants = JSON.parse(loadEvent.target.result);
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
        setCombatants(restoredCombatants);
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
          const maxHitPoints = Number(combatant.hit_points) || hitPoints || 1;
          const healthPercent = Math.max(0, Math.min(100, (hitPoints / maxHitPoints) * 100));
          return <article className={`combatant-row ${index === currentCombatantIndex ? "active-turn" : ""}`} key={combatant.encounter_id}>
            <div className="turn-marker">{index === currentCombatantIndex ? "▶" : String(index + 1).padStart(2, "0")}</div>
            <div className="combatant-identity"><strong>{combatant.encounter_name}</strong><small>{combatant.type || "Creature"} · {combatant.challenge_rating ? `CR ${combatant.challenge_rating}` : "Custom"}</small></div>
            <label className="combatant-field"><span>Init</span><input type="number" value={combatant.encounter_initiative} onChange={(event) => updateCombatantValue(combatant.encounter_id, "encounter_initiative", event.target.value)} /></label>
            <label className="combatant-field health-field"><span>HP</span><input type="number" value={combatant.encounter_hit_points} onChange={(event) => updateCombatantValue(combatant.encounter_id, "encounter_hit_points", event.target.value)} /><i style={{ width: `${healthPercent}%` }} /></label>
            <label className="combatant-field"><span>AC</span><input type="number" value={combatant.encounter_armor_class} onChange={(event) => updateCombatantValue(combatant.encounter_id, "encounter_armor_class", event.target.value)} /></label>
            <div className="row-actions"><button onClick={() => showCombatantDetails(combatant)}>Details</button><button className="remove-action" onClick={() => removeCombatant(combatant.encounter_id)} aria-label={`Remove ${combatant.encounter_name}`}>×</button></div>
          </article>;
        })}</div> : <div className="empty-encounter"><span>✦</span><p>Add a monster above to start building your initiative order.</p></div>}
      </section>

      <section className="encounter-controls"><button className="secondary-action" onClick={previousCombatant} disabled={!encounterStarted}>← Previous</button><button className="primary-action" onClick={encounterStarted ? nextCombatant : startEncounter} disabled={!combatants.length}>{encounterStarted ? "Next turn →" : "Start encounter"}</button><button className="secondary-action" onClick={nextCombatant} disabled={!encounterStarted}>Skip →</button></section>

      {showPopup && selectedCombatant && <div className="popup-overlay" onClick={() => setShowPopup(false)}><div className="popup-content" onClick={(event) => event.stopPropagation()}><button className="close-btn" onClick={() => setShowPopup(false)}>×</button>{selectedCombatant.getCombatantCard()}</div></div>}
    </main>
  );
};

export default EncounterTable;
