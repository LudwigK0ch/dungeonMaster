import { Link } from "react-router-dom";
import "./Home.css";

const Home = () => {
	return (
		<main className="home-page">
			<section className="home-hero">
				<div className="home-hero-copy">
					<span className="home-eyebrow">Dungeon Master’s table</span>
					<h1>Keep the story ready for its next turn.</h1>
					<p>Dungeon Master is a private workspace for preparing campaigns, writing session notes, and running encounters without losing the thread of the adventure.</p>
					<div className="home-actions">
						<Link className="home-primary-action" to="/campaigns">Open campaigns</Link>
						<Link className="home-secondary-action" to="/encounter">Run an encounter</Link>
					</div>
				</div>
				<div className="home-hero-emblem" aria-hidden="true">
					<span>✦</span>
					<strong>ROLL<br />FOR<br />STORY</strong>
				</div>
			</section>

			<section className="home-section" aria-labelledby="workspace-heading">
				<div className="home-section-heading">
					<div><span className="home-eyebrow">Your toolkit</span><h2 id="workspace-heading">Everything at the table</h2></div>
					<p>Use each workspace for a different part of your session, then move between them whenever inspiration strikes.</p>
				</div>
				<div className="home-feature-grid">
					<article className="home-feature-card">
						<span className="feature-number">01</span>
						<div className="feature-icon">✧</div>
						<h3>Campaign journal</h3>
						<p>Create multiple campaigns, organize chapters, and keep the text and notes you need for every session.</p>
						<Link to="/campaigns">Manage campaigns <span>→</span></Link>
					</article>
					<article className="home-feature-card featured-card">
						<span className="feature-number">02</span>
						<div className="feature-icon">⚔</div>
						<h3>Encounter table</h3>
						<p>Search the monster library, build initiative, track hit points, and move through turns with less table clutter.</p>
						<Link to="/encounter">Open encounter table <span>→</span></Link>
					</article>
					<article className="home-feature-card">
						<span className="feature-number">03</span>
						<div className="feature-icon">◈</div>
						<h3>Local by design</h3>
						<p>Campaign notes stay in your local backend data file, while active fights remain available during your browser session.</p>
						<span className="feature-note">No account required</span>
					</article>
				</div>
			</section>

			<section className="home-guide" aria-labelledby="guide-heading">
				<div><span className="home-eyebrow">A simple ritual</span><h2 id="guide-heading">From preparation to play</h2></div>
				<div className="home-steps">
					<div><span>1</span><p><strong>Prepare</strong> your campaign chapters and session notes.</p></div>
					<div><span>2</span><p><strong>Gather</strong> creatures and roll initiative.</p></div>
					<div><span>3</span><p><strong>Play</strong> the scene while the table tracks the details.</p></div>
				</div>
			</section>
		</main>
	);
};

export default Home;
