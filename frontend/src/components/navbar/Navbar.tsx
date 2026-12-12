import { useState } from "react";
import { Link } from "react-router-dom";

const Navbar = () => {
	const [isMenuOpen, setIsMenuOpen] = useState(false);
	const closeMenu = () => setIsMenuOpen(false);

	return (
		<nav className="navbar sticky-top navbar-expand-lg navbar-dark app-navbar">
			<Link className="navbar-brand" to="/" onClick={closeMenu}>
				<span className="brand-sigil" aria-hidden="true">✦</span>
				<span>DungeonMaster</span>
			</Link>
			<button
				className="navbar-toggler"
				type="button"
				aria-controls="navbarNavAltMarkup"
				aria-expanded={isMenuOpen}
				aria-label="Toggle navigation"
				onClick={() => setIsMenuOpen((open) => !open)}
			>
				<span className="navbar-toggler-icon"></span>
			</button>
			<div className={`collapse navbar-collapse ${isMenuOpen ? "show" : ""}`} id="navbarNavAltMarkup">
				<div className="navbar-nav">
					<Link className="nav-item nav-link" to="/" onClick={closeMenu}>
						Home
					</Link>
					<Link className="nav-item nav-link" to="/campaigns" onClick={closeMenu}>
						Campaigns
					</Link>
					<Link className="nav-item nav-link" to="/encounter" onClick={closeMenu}>
						Encounter
					</Link>
				</div>
			</div>
		</nav>
	);
};

export default Navbar;
