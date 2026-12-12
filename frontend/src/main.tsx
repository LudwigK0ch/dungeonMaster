import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import "../node_modules/bootstrap/dist/css/bootstrap.css";
import "./global.css";
import Navbar from "./components/navbar/Navbar";
import EncounterTable from "./components/encounterTable/EncounterTable.jsx";
import PlayerView from "./components/encounterTable/PlayerView.jsx";
import Home from "./components/home/Home";
import Campaigns from "./components/campaigns/Campaigns";

const Application = () => {
  const location = useLocation();
  const isPlayerView = location.pathname === "/player";

  return <>
    {!isPlayerView && <Navbar />}
    <div className={isPlayerView ? "" : "container app-content"}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/campaigns" element={<Campaigns />} />
        <Route path="/encounter" element={<EncounterTable />} />
        <Route path="/player" element={<PlayerView />} />
      </Routes>
    </div>
  </>;
};

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Router>
      <Application />
    </Router>
  </StrictMode>
);
