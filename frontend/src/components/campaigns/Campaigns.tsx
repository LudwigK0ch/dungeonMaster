import { useEffect, useState } from "react";
import "./Campaigns.css";
import { campaignData, type Campaign, type Chapter } from "../../data/campaignData";

const campaignApiUrl = import.meta.env.VITE_CAMPAIGN_API_URL;

const Campaigns = () => {
  const [campaigns, setCampaigns] = useState<Campaign[]>(campaignData);
  const [campaignsLoaded, setCampaignsLoaded] = useState(false);
  const [activeCampaignId, setActiveCampaignId] = useState(campaigns[0]?.id ?? 1);
  const [isEditingName, setIsEditingName] = useState(false);
  const activeCampaign = campaigns.find((campaign) => campaign.id === activeCampaignId) ?? campaigns[0];
  const chapters = activeCampaign?.chapters ?? [];
  const campaignName = activeCampaign?.name ?? "No campaign selected";
  const [activeChapterId, setActiveChapterId] = useState(chapters[0]?.id ?? 0);
  const activeChapter = chapters.find((chapter) => chapter.id === activeChapterId) ?? chapters[0];

  useEffect(() => {
    void fetch(campaignApiUrl)
      .then((response) => {
        if (!response.ok) throw new Error("Campaign data could not be loaded");
        return response.json() as Promise<Campaign[]>;
      })
      .then((savedCampaigns) => {
        const loadedCampaigns = savedCampaigns.length > 0 ? savedCampaigns : campaignData;
        setCampaigns(loadedCampaigns);
        if (loadedCampaigns.length > 0) {
          setActiveCampaignId(loadedCampaigns[0].id);
          setActiveChapterId(loadedCampaigns[0].chapters[0]?.id ?? 0);
        }
      })
      .catch(() => {
        // The committed seed data is used if the local backend is unavailable.
      })
      .finally(() => setCampaignsLoaded(true));
  }, []);

  useEffect(() => {
    if (!campaignsLoaded) return;
    void fetch(campaignApiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(campaigns),
    }).catch(() => {
      // The page remains usable, but persistence requires the backend to be running.
    });
  }, [campaigns, campaignsLoaded]);

  const updateActiveCampaign = (changes: Partial<Campaign>) => setCampaigns((current) => current.map((campaign) => campaign.id === activeCampaign?.id ? { ...campaign, ...changes } : campaign));
  const updateActiveChapter = (changes: Partial<Chapter>) => updateActiveCampaign({ chapters: chapters.map((chapter) => chapter.id === activeChapterId ? { ...chapter, ...changes } : chapter) });
  const addChapter = () => {
    const nextChapter = { id: Date.now(), title: `Chapter ${chapters.length + 1}`, description: "Add a short description for this part of your campaign.", status: "Planned" as const, notes: "" };
    updateActiveCampaign({ chapters: [...chapters, nextChapter] });
    setActiveChapterId(nextChapter.id);
  };
  const deleteActiveChapter = () => {
    if (chapters.length === 1) return;
    const remaining = chapters.filter((chapter) => chapter.id !== activeChapterId);
    updateActiveCampaign({ chapters: remaining });
    setActiveChapterId(remaining[0].id);
  };
  const createCampaign = () => {
    const nextCampaign = { id: Date.now(), name: "Untitled campaign", description: "Add a description for your new campaign.", lastSession: "", partySize: 0, nextSession: "", chapters: [{ id: Date.now() + 1, title: "First chapter", description: "Add a short description for this part of your campaign.", status: "Planned" as const, notes: "" }] };
    setCampaigns((current) => [...current, nextCampaign]);
    setActiveCampaignId(nextCampaign.id);
    setActiveChapterId(nextCampaign.chapters[0].id);
  };
  const selectCampaign = (id: number) => {
    const campaign = campaigns.find((item) => item.id === id);
    setActiveCampaignId(id);
    setActiveChapterId(campaign?.chapters[0]?.id ?? 0);
    setIsEditingName(false);
  };

  if (!activeCampaign) {
    return (
      <main className="campaigns-page">
        <section className="campaign-hero">
          <div>
            <div className="eyebrow">Campaign workspace</div>
            <h1>No campaigns yet</h1>
            <p className="campaign-subtitle">Create your first campaign to start keeping track of chapters, sessions, and notes.</p>
          </div>
          <button className="primary-button" onClick={createCampaign}>+ New campaign</button>
        </section>
        <section className="empty-campaign-state">
          <span className="empty-campaign-icon">✦</span>
          <h2>Your campaign journal is ready</h2>
          <p>Everything you write here will be saved to the local campaign data file.</p>
          <button className="primary-button" onClick={createCampaign}>Create your first campaign</button>
        </section>
      </main>
    );
  }

  return (
    <main className="campaigns-page">
      <section className="campaign-hero">
        <div>
          <div className="eyebrow">Campaign workspace</div>
          {isEditingName ? <input className="campaign-name-input" value={campaignName} autoFocus onChange={(event) => updateActiveCampaign({ name: event.target.value })} onBlur={() => setIsEditingName(false)} onKeyDown={(event) => event.key === "Enter" && setIsEditingName(false)} /> : <h1 onClick={() => setIsEditingName(true)} title="Click to rename">{campaignName} <span className="edit-mark">✎</span></h1>}
          <p className="campaign-subtitle">{activeCampaign.description}</p>
        </div>
        <div className="hero-actions"><select className="campaign-picker" value={activeCampaignId} onChange={(event) => selectCampaign(Number(event.target.value))}>{campaigns.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}</select><button className="primary-button" onClick={createCampaign}>+ New campaign</button><button className="secondary-button" onClick={addChapter}>+ Chapter</button><span className="saved-status"><span className="status-dot" /> All changes saved</span></div>
      </section>

      <section className="campaign-stats" aria-label="Campaign summary">
        <div><span className="stat-label">Progress</span><strong>Chapter {Math.max(chapters.findIndex((chapter) => chapter.id === activeChapterId) + 1, 1)} of {chapters.length}</strong></div><label className="editable-stat"><span className="stat-label">Last session</span><input type="date" value={activeCampaign.lastSession} onChange={(event) => updateActiveCampaign({ lastSession: event.target.value })} /></label><label className="editable-stat"><span className="stat-label">Party</span><span className="party-input"><input type="number" min="0" value={activeCampaign.partySize} onChange={(event) => updateActiveCampaign({ partySize: Number(event.target.value) })} /><span>adventurers</span></span></label><label className="editable-stat"><span className="stat-label">Next session</span><input className="next-session" type="date" value={activeCampaign.nextSession} onChange={(event) => updateActiveCampaign({ nextSession: event.target.value })} /></label>
      </section>

      <div className="campaign-layout">
        <aside className="chapter-sidebar">
          <div className="sidebar-heading"><div><span className="eyebrow">Story outline</span><h2>Chapters</h2></div><span className="chapter-count">{chapters.length}</span></div>
          <div className="chapter-list">{chapters.map((chapter, index) => <button className={`chapter-item ${chapter.id === activeChapterId ? "active" : ""}`} key={chapter.id} onClick={() => setActiveChapterId(chapter.id)}><span className="chapter-number">{String(index + 1).padStart(2, "0")}</span><span className="chapter-copy"><strong>{chapter.title}</strong><small>{chapter.status}</small></span><span className={`chapter-status ${chapter.status.toLowerCase().replace(" ", "-")}`} /></button>)}</div>
          <button className="add-chapter-button" onClick={addChapter}>＋ Add chapter</button>
        </aside>

        <section className="chapter-editor">
          <div className="editor-header"><div><span className="chapter-kicker">Chapter {String(chapters.findIndex((chapter) => chapter.id === activeChapterId) + 1).padStart(2, "0")}</span><input className="chapter-title-input" value={activeChapter.title} onChange={(event) => updateActiveChapter({ title: event.target.value })} /></div><div className="editor-tools"><select value={activeChapter.status} onChange={(event) => updateActiveChapter({ status: event.target.value as Chapter["status"] })}><option>In progress</option><option>Planned</option><option>Complete</option></select><button className="icon-button" onClick={deleteActiveChapter} aria-label="Delete chapter" title="Delete chapter">⌫</button></div></div>
          <input className="chapter-description" value={activeChapter.description} onChange={(event) => updateActiveChapter({ description: event.target.value })} />
          <div className="editor-divider" />
          <div className="notes-heading"><div><span className="eyebrow">Session prep</span><h2>Notes &amp; text</h2></div><span className="word-count">{activeChapter.notes.trim() ? `${activeChapter.notes.trim().split(/\s+/).length} words` : "Empty notes"}</span></div>
          <textarea className="notes-editor" value={activeChapter.notes} onChange={(event) => updateActiveChapter({ notes: event.target.value })} placeholder="Write everything you need for this session..." />
          <div className="editor-footer"><span>Plain text is perfect here. Use bullets, scene cues, NPC voices, or reminders.</span><button className="subtle-button" onClick={() => updateActiveChapter({ notes: "" })}>Clear notes</button></div>
        </section>
      </div>
    </main>
  );
};

export default Campaigns;
