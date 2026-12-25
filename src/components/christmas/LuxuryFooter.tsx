'use client';

import React from 'react';

export interface LuxuryFooterProps {
  isLoggedIn: boolean;
  onNavigateHome: () => void;
  onNavigateAbout: () => void;
  onNavigateJoin: () => void;
  onNavigateLogin: () => void;
  onNavigateDashboard: () => void;
  onNavigateGames: () => void;
  onNavigateProfile: () => void;
}

export function LuxuryFooter({
  isLoggedIn,
  onNavigateHome,
  onNavigateAbout,
  onNavigateJoin,
  onNavigateLogin,
  onNavigateDashboard,
  onNavigateGames,
  onNavigateProfile
}: LuxuryFooterProps) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="lux-ftr-outer">
      <div className="lux-ftr-card">
        <div className="lux-ftr-gold-top" aria-hidden="true" />

        <div className="lux-ftr-grid">
          {/* Column 1: Brand & Festive Story */}
          <div className="lux-ftr-brand-col">
            <div className="lux-ftr-brand-row">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/header/emerald-gift-3d.webp"
                alt=""
                aria-hidden="true"
                className="lux-ftr-gift-icon"
              />
              <div className="lux-ftr-brand-text">
                <span className="lux-ftr-title">Secret Santa</span>
                <span className="lux-ftr-years">2026</span>
              </div>
            </div>

            <p className="lux-ftr-tagline">
              Different Cities. Wonderful People. One Festive Surprise.
            </p>
            <p className="lux-ftr-desc">
              Connecting colleagues across cities through thoughtful gifts and
              shared smiles as we wrap up 2026 and welcome 2027 together.
            </p>
          </div>

          {/* Column 2: Quick Navigation */}
          <div className="lux-ftr-links-col">
            <h3>Explore</h3>
            <ul>
              {isLoggedIn ? (
                <>
                  <li>
                    <button type="button" onClick={onNavigateDashboard}>
                      My Dashboard
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={onNavigateGames}>
                      Festive Activities
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={onNavigateProfile}>
                      My Gift Profile
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={onNavigateAbout}>
                      About the Celebration
                    </button>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <button type="button" onClick={onNavigateHome}>
                      Home
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={onNavigateAbout}>
                      About the Celebration
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={onNavigateJoin}>
                      Join the Celebration
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={onNavigateLogin}>
                      Member Login
                    </button>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Column 3: Organiser & Celebration Contact */}
          <div className="lux-ftr-contact-col">
            <h3>Organiser</h3>
            <p className="lux-ftr-org-name">Dr. Y V K Ravikumar</p>
            <p className="lux-ftr-org-loc">
              Off Campus Center C2, Road No. 36, Jubilee Hills, Hyderabad –
              500033
            </p>
            <div className="lux-ftr-contact-links">
              <a href="mailto:yvk.ravikumar@pilani.bits-pilani.ac.in">
                yvk.ravikumar@pilani.bits-pilani.ac.in
              </a>
              <a href="tel:+919490233116">+91 94902 33116</a>
            </div>
          </div>
        </div>

        <div className="lux-ftr-bottom">
          <span>
            © 2026 Secret Santa · Welcoming 2027 with friendship and thoughtful
            surprises.
          </span>

          <button
            type="button"
            onClick={scrollToTop}
            className="lux-ftr-top-btn"
          >
            Back to Top ↑
          </button>
        </div>
      </div>
    </footer>
  );
}
