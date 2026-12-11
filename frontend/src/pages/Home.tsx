import { useState } from "react";
import { GoalVisionSection } from "../components/GoalVisionSection";
import { NorseLogo } from "../components/NorseLogo";

// Swap the URL below with your own image link anytime:
const HERO_IMAGE_URL = "/images/hero-doctor-patient.jpg";

function Home() {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  function handleMouseMove(e: React.MouseEvent<HTMLElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 14;
    const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 10;
    setParallax({ x: -nx, y: -ny });
  }

  function handleMouseLeave() {
    setParallax({ x: 0, y: 0 });
  }

  return (
    <div className="nc-landing">
      {/* Solid Sea-Blue Top Navigation Bar */}
      <header className="nc-topbar anim-nav">
        <div className="nc-bar">
          <a className="brand-link" href="#/">
            <NorseLogo light />
          </a>

          <nav className="nc-nav" aria-label="Primary">
            <a href="#manage">Overview</a>
            <a href="#our-goal">Our Goal</a>
            <a href="#departments">Departments</a>
          </nav>

          <div className="nc-nav-actions">
            <a className="nc-nav-btn doctor" href="#/login/doctor">I am a Doctor</a>
            <a className="nc-nav-btn patient" href="#/login/patient">I am a Patient</a>
          </div>
        </div>
      </header>

      <main>
        {/* Full-Width Photographic Hero with Entrance & Parallax Animation */}
        <section
          className="nc-hero"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          <div
            className="nc-hero-bg"
            style={{
              backgroundImage: `url(${HERO_IMAGE_URL})`,
              transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0) scale(1.04)`,
            }}
            aria-hidden="true"
          />
          <div className="nc-hero-scrim" aria-hidden="true" />
          <div className="nc-hero-glow" aria-hidden="true" />

          <div className="nc-hero-inner">
            <div className="nc-hero-copy">
              <h1 className="anim-up d1">
                The Most Trusted EHR for Connected Care
              </h1>
              <p className="nc-hero-sub anim-up d2">
                One shared medical record across every Norse Care department—giving doctors full clinical context and patients instant clarity.
              </p>

              <div className="nc-hero-buttons anim-up d3">
                <a className="nc-cta-primary" href="#/login/doctor">
                  I am a Doctor
                </a>
                <a className="nc-cta-secondary" href="#/login/patient">
                  I am a Patient
                </a>
              </div>

              <p className="nc-hero-trust anim-up d4">
                <span className="nc-trust-dot" aria-hidden="true" />
                Norse Care Health Network · 7 Clinical Departments · Unified Patient History
              </p>
            </div>
          </div>
        </section>

        {/* Light Sea-Blue Centered Summary Strip */}
        <section id="manage" className="nc-summary-strip anim-up d4">
          <div className="nc-strip-inner">
            <h2>Manage Everything in One Place</h2>
            <p>
              Norse Care® is a complete hospital record system with everything clinicians and patients need to search histories,
              document visits, prescribe medications, and coordinate referrals across departments—all in one place.
            </p>
          </div>
        </section>

        {/* Cinematic 3D Scroll-Driven Our Goal & Vision Section */}
        <GoalVisionSection />

        {/* Compact Departments Band */}
        <section id="departments" className="nc-dept-band">
          <div className="nc-dept-inner">
            <span className="eyebrow">Connected Norse Care Departments</span>
            <div className="department-pills">
              {[
                "Emergency",
                "General Medicine",
                "Cardiology",
                "Neurology",
                "Orthopedics",
                "Dermatology",
                "Radiology",
              ].map((dept) => (
                <span className="dept-pill" key={dept}>
                  <span className="dept-dot" />
                  {dept}
                </span>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="footer-inner">
          <NorseLogo size={24} />
          <p className="note">
            Norse Care EHR · Sea Blue &amp; White · Sample data is synthetic for demonstration.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default Home;
