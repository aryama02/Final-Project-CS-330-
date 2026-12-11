import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function GoalVisionSection() {
  const sectionRef = useRef<HTMLElement>(null);

  const [statMillions, setStatMillions] = useState(0);
  const [statSafety, setStatSafety] = useState(0);
  const [statHarm, setStatHarm] = useState(0);

  useEffect(() => {
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isReduced) {
      setStatMillions(12);
      setStatSafety(795000);
      setStatHarm(50);
      return;
    }

    const ctx = gsap.context(() => {
      gsap.from(".gv-intro-anim", {
        y: 24,
        opacity: 0,
        duration: 0.7,
        stagger: 0.12,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".gv-intro",
          start: "top 84%",
          once: true,
        },
      });

      gsap.from(".gv-stat-card", {
        y: 26,
        opacity: 0,
        duration: 0.65,
        stagger: 0.16,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".gv-stats-grid",
          start: "top 84%",
          once: true,
        },
      });

      const counters = { m: 0, s: 0, h: 0 };
      gsap.to(counters, {
        m: 12,
        duration: 1.3,
        ease: "power2.out",
        scrollTrigger: { trigger: ".gv-stats-grid", start: "top 84%", once: true },
        onUpdate: () => setStatMillions(Math.round(counters.m)),
      });
      gsap.to(counters, {
        s: 795000,
        duration: 1.6,
        delay: 0.15,
        ease: "power2.out",
        scrollTrigger: { trigger: ".gv-stats-grid", start: "top 84%", once: true },
        onUpdate: () => setStatSafety(Math.round(counters.s)),
      });
      gsap.to(counters, {
        h: 50,
        duration: 1.3,
        delay: 0.3,
        ease: "power2.out",
        scrollTrigger: { trigger: ".gv-stats-grid", start: "top 84%", once: true },
        onUpdate: () => setStatHarm(Math.round(counters.h)),
      });

      gsap.from(".gv-vision-banner", {
        y: 22,
        opacity: 0,
        duration: 0.7,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".gv-vision-banner",
          start: "top 86%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section id="our-goal" ref={sectionRef} className="gv-section">
      <div className="gv-container">
        <header className="gv-intro">
          <span className="gv-eyebrow gv-intro-anim">Our Goal &amp; Vision</span>
          <h2 className="gv-headline gv-intro-anim">
            Healthcare should never lose sight of a patient&apos;s history.
          </h2>
          <p className="gv-intro-text gv-intro-anim">
            Every diagnosis, prescription, hospital visit, and medical decision contributes to a patient&apos;s story.
            Yet healthcare information can become fragmented across providers and institutions. We aim to change that.
          </p>
        </header>

        <div className="gv-stats-grid" aria-label="Healthcare information continuity statistics">
          <article className="gv-stat-card">
            <span className="gv-stat-tag">Diagnostic Errors</span>
            <div className="gv-stat-number">
              {statMillions} <span>MILLION</span>
            </div>
            <p className="gv-stat-lead">
              U.S. adults experience diagnostic errors in outpatient care every year.
            </p>
            <p className="gv-stat-desc">
              Diagnostic errors remain a significant challenge in modern healthcare, highlighting the importance of
              accurate and accessible patient information.
            </p>
            <p className="gv-stat-source">Source: BMJ Quality &amp; Safety (2014).</p>
          </article>

          <article className="gv-stat-card">
            <span className="gv-stat-tag">Patient Safety</span>
            <div className="gv-stat-number">
              {statSafety.toLocaleString("en-US")}
            </div>
            <p className="gv-stat-lead">
              Estimated annual U.S. deaths or permanent disabilities associated with diagnostic errors.
            </p>
            <p className="gv-stat-desc">
              Diagnostic errors can have life-changing consequences. Better access to relevant medical information can
              help support more informed clinical decisions.
            </p>
            <p className="gv-stat-source">Source: BMJ Quality &amp; Safety (2023).</p>
          </article>

          <article className="gv-stat-card">
            <span className="gv-stat-tag">Preventable Healthcare Harm</span>
            <div className="gv-stat-number">
              {statHarm}%<span>+</span>
            </div>
            <p className="gv-stat-lead">
              More than half of patient harm in healthcare is considered preventable.
            </p>
            <p className="gv-stat-desc">
              Improving healthcare information systems and communication is an important part of building safer
              healthcare environments.
            </p>
            <p className="gv-stat-source">Source: World Health Organization (2023).</p>
          </article>
        </div>

        <div className="gv-vision-banner">
          <span className="gv-eyebrow">Our Vision</span>
          <h3>The future of healthcare is connected.</h3>
          <p>
            We are building toward a world where medical history is never lost, healthcare information is never
            unnecessarily fragmented, and every patient receives care informed by their complete medical journey.
          </p>
          <p className="gv-vision-tagline">
            Better information. More connected care. A healthier future.
          </p>
        </div>
      </div>
    </section>
  );
}
