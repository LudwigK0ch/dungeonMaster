import { useEffect, useState } from "react";
import { Combatant } from "./Combatant";
import { createEncounterChannel, readEncounterSnapshot } from "./encounterSync";
import "./PlayerView.css";

const DEFAULT_GRID = { columns: 12, rows: 12 };

const getCombatantImageUrl = (combatant) => Object.assign(new Combatant(), combatant).getImageUrl();

const normalizeState = (snapshot) => {
  if (!snapshot || !Array.isArray(snapshot.combatants)) return null;
  return {
    ...snapshot,
    battleMapGrid: snapshot.battleMapGrid || DEFAULT_GRID,
    battleMapGridEnabled: snapshot.battleMapGridEnabled !== false,
    battleMapTokenSize: snapshot.battleMapTokenSize || 48,
  };
};

const PlayerView = () => {
  const [encounter, setEncounter] = useState(() => normalizeState(readEncounterSnapshot()));

  useEffect(() => {
    const channel = createEncounterChannel();
    if (!channel) return undefined;
    channel.onmessage = (event) => {
      if (event.data?.type === "encounter-state") setEncounter(normalizeState(event.data.state));
    };
    channel.postMessage({ type: "request-encounter-state" });
    const handleWindowMessage = (event) => {
      if (event.origin === window.location.origin && event.data?.type === "encounter-state") setEncounter(normalizeState(event.data.state));
    };
    window.addEventListener("message", handleWindowMessage);
    window.opener?.postMessage({ type: "request-encounter-state" }, window.location.origin);
    return () => { channel.close(); window.removeEventListener("message", handleWindowMessage); };
  }, []);

  const grid = encounter?.battleMapGrid || DEFAULT_GRID;
  const currentCombatant = encounter?.combatants?.[encounter.currentCombatantIndex];

  if (!encounter) {
    return <main className="player-view empty-player-view"><div><span className="eyebrow">Player view</span><h1>Waiting for the encounter</h1><p>Open the player view from the Encounter page to mirror the active battle map.</p></div></main>;
  }

  const mapStyle = {
    gridTemplateColumns: `repeat(${grid.columns}, 1fr)`,
    aspectRatio: encounter.battleMapGridEnabled ? "1 / 1" : (encounter.battleMapDimensions ? `${encounter.battleMapDimensions.width} / ${encounter.battleMapDimensions.height}` : "3 / 2"),
    ...(encounter.battleMapImage ? {
      backgroundImage: `url("${encounter.battleMapImage}")`,
      backgroundSize: "contain",
      backgroundRepeat: "no-repeat",
      backgroundPosition: "center",
      backgroundColor: "#d8d0c4"
    } : {})
  };

  return <main className="player-view">
    <header className="player-view-header"><div><span className="eyebrow">Player view</span><h1>{encounter.encounterName || "The battlefield"}</h1></div><div className="player-turn"><span>Round {encounter.round || "—"}</span><strong>{currentCombatant?.encounter_name || "Awaiting initiative"}</strong></div></header>
    <section className={`player-map ${encounter.battleMapGridEnabled ? "" : "player-map-free"}`} style={mapStyle}>
      {Array.from({ length: grid.columns * grid.rows }, (_, cellIndex) => {
        const x = cellIndex % grid.columns;
        const y = Math.floor(cellIndex / grid.columns);
        const occupants = encounter.combatants.filter((combatant) => Math.round(combatant.position?.x ?? 0) === x && Math.round(combatant.position?.y ?? 0) === y);
        return <div className="player-map-cell" key={`${x}:${y}`}>
          {encounter.battleMapGridEnabled && occupants.map((combatant) => <div className={`player-token ${combatant.encounter_id === currentCombatant?.encounter_id ? "player-token-current" : ""} ${Number(combatant.encounter_hit_points) <= 0 ? "player-token-defeated" : ""}`} style={{ "--token-size": `${encounter.battleMapTokenSize || 48}px` }} key={combatant.encounter_id}>
            {getCombatantImageUrl(combatant) ? <img src={getCombatantImageUrl(combatant)} alt="" /> : <span>{combatant.encounter_name?.slice(0, 2).toUpperCase() || "??"}</span>}
          </div>)}
        </div>;
      })}
      {!encounter.battleMapGridEnabled && <div className="player-free-layer">{encounter.combatants.map((combatant) => <div className={`player-token player-free-token ${combatant.encounter_id === currentCombatant?.encounter_id ? "player-token-current" : ""} ${Number(combatant.encounter_hit_points) <= 0 ? "player-token-defeated" : ""}`} style={{ "--token-size": `${encounter.battleMapTokenSize || 48}px`, left: `${((combatant.position?.x || 0) + 0.5) / grid.columns * 100}%`, top: `${((combatant.position?.y || 0) + 0.5) / grid.rows * 100}%` }} key={combatant.encounter_id}>
        {getCombatantImageUrl(combatant) ? <img src={getCombatantImageUrl(combatant)} alt="" /> : <span>{combatant.encounter_name?.slice(0, 2).toUpperCase() || "??"}</span>}
      </div>)}</div>}
      {encounter.fogOfWarEnabled && !encounter.fogRevealedAll && <svg className="player-fog-overlay" viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="Fog of war"><defs><mask id="player-fog-mask"><rect width="100" height="100" fill="white" />{(encounter.revealedFogAreas || []).map((area, index) => <circle key={`${area.x}-${area.y}-${index}`} cx={area.x * 100} cy={area.y * 100} r={area.radius * 100} fill="black" />)}</mask></defs><rect width="100" height="100" fill="#17131f" mask="url(#player-fog-mask)" /></svg>}
    </section>
    <footer className="player-view-footer"><span>{encounter.combatants.filter((combatant) => Number(combatant.encounter_hit_points) > 0).length} allies and foes remain</span><span>Player view updates automatically</span></footer>
  </main>;
};

export default PlayerView;
