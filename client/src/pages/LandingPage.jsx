import { Link } from "react-router-dom";
import {
  ShieldCheck, ScanSearch, Gauge, Globe2, FileText, ArrowRight,
  CheckCircle2, LockKeyhole, Activity, ChevronRight
} from "lucide-react";
import "./LandingPage.css";

const features = [
  {
    icon: ScanSearch,
    title: "Website Vulnerability Scanning",
    text: "Assess publicly reachable websites for common security weaknesses and configuration issues."
  },
  {
    icon: LockKeyhole,
    title: "TLS & DNS Checks",
    text: "Review certificate and transport security details alongside important DNS configuration signals."
  },
  {
    icon: Gauge,
    title: "Risk Assessment",
    text: "Organize findings by severity and enrich supported issues with CVSS-based risk context."
  },
  {
    icon: ShieldCheck,
    title: "OWASP-Oriented Checks",
    text: "Run selected web security checks inspired by widely recognized OWASP guidance."
  },
  {
    icon: Globe2,
    title: "OSINT Discovery",
    text: "Collect useful public domain and website intelligence from supported open sources."
  },
  {
    icon: FileText,
    title: "Security Reports",
    text: "Review scan history and generate downloadable PDF reports for recorded assessments."
  }
];

const steps = [
  ["01", "Enter a target", "Submit a website you own or are authorized to assess."],
  ["02", "Run the assessment", "CyberShield checks supported security and configuration signals."],
  ["03", "Review the findings", "Explore severity, technical details, and risk context."],
  ["04", "Export your report", "Keep a PDF record to support remediation and review."]
];

export default function LandingPage() {
  return (
    <main className="cs-landing">
      <div className="cs-grid-glow" aria-hidden="true" />
      <header className="cs-nav">
        <Link to="/" className="cs-brand" aria-label="CyberShield home">
          <span className="cs-brand-icon"><ShieldCheck size={22} /></span>
          <span>Cyber<span>Shield</span></span>
        </Link>
        <nav className="cs-nav-links">
          <a href="#features">Features</a>
          <a href="#workflow">How it works</a>
          <a href="#about">About</a>
        </nav>
        <div className="cs-nav-actions">
          <Link className="cs-login" to="/login">Log in</Link>
          <Link className="cs-nav-cta" to="/register">Get started <ArrowRight size={16} /></Link>
        </div>
      </header>

      <section className="cs-hero">
        <video className="cs-hero-video" autoPlay muted loop playsInline preload="metadata" aria-hidden="true">
          <source src="/videos/cybershield-auth-bg.mp4" type="video/mp4" />
        </video>
        <div className="cs-hero-video-overlay" aria-hidden="true" />
        <div className="cs-hero-copy">
          <div className="cs-eyebrow"><span className="cs-live-dot" /> WEB SECURITY & RISK ASSESSMENT</div>
          <h1>See your security risks.<br /><span>Strengthen your defense.</span></h1>
          <p className="cs-hero-text">
            CyberShield helps you assess website security, understand potential vulnerabilities,
            and turn technical findings into clear risk insights.
          </p>
          <div className="cs-hero-buttons">
            <Link to="/register" className="cs-primary-cta">Start assessing <ArrowRight size={18} /></Link>
            <Link to="/login" className="cs-secondary-cta">Sign in to your workspace <ChevronRight size={17} /></Link>
          </div>
          <div className="cs-trust-line"><CheckCircle2 size={16} /> Designed for authorized security assessments</div>
        </div>

        <div className="cs-visual" aria-label="Illustrative CyberShield risk assessment dashboard">
          <div className="cs-orbit cs-orbit-one" />
          <div className="cs-orbit cs-orbit-two" />
          <div className="cs-shield-art"><ShieldCheck size={94} strokeWidth={1.35} /></div>
          <div className="cs-mini-card cs-mini-top">
            <span className="cs-mini-icon orange"><Activity size={17} /></span>
            <div><small>ASSESSMENT STATUS</small><strong><span className="cs-status-dot" /> Ready to scan</strong></div>
          </div>
          <div className="cs-mini-card cs-mini-bottom">
            <div className="cs-mini-score"><span>RISK</span><strong>Analysis</strong></div>
            <div className="cs-mini-bars"><i /><i /><i /><i /><i /></div>
            <small>Findings organized by severity</small>
          </div>
          <div className="cs-floating-tag"><LockKeyhole size={15} /> Security insights</div>
        </div>
      </section>

      <section className="cs-stats-strip">
        <div><strong>Multi-layer</strong><span>Assessment approach</span></div>
        <div><strong>CVSS-informed</strong><span>Risk context</span></div>
        <div><strong>PDF</strong><span>Report export</span></div>
        <div><strong>OSINT</strong><span>Public-source discovery</span></div>
      </section>

      <section className="cs-section" id="features">
        <div className="cs-section-heading">
          <div className="cs-eyebrow">CAPABILITIES</div>
          <h2>Security assessment, <span>made clearer.</span></h2>
          <p>Explore key modules available in the CyberShield assessment workspace.</p>
        </div>
        <div className="cs-feature-grid">
          {features.map(({ icon: Icon, title, text }) => (
            <article className="cs-feature-card" key={title}>
              <div className="cs-feature-icon"><Icon size={21} /></div>
              <h3>{title}</h3>
              <p>{text}</p>
              <span className="cs-card-arrow"><ArrowRight size={16} /></span>
            </article>
          ))}
        </div>
      </section>

      <section className="cs-workflow" id="workflow">
        <div className="cs-section-heading">
          <div className="cs-eyebrow">HOW IT WORKS</div>
          <h2>From target to <span>actionable insight.</span></h2>
          <p>A simple workflow to help users understand and document security findings.</p>
        </div>
        <div className="cs-steps">
          {steps.map(([number, title, text]) => (
            <article className="cs-step" key={number}>
              <span className="cs-step-number">{number}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="cs-about" id="about">
        <div className="cs-about-mark"><ShieldCheck size={34} /></div>
        <div>
          <div className="cs-eyebrow">CYBERSHIELD WORKSPACE</div>
          <h2>Understand the findings.<br /><span>Plan the next step.</span></h2>
          <p>Sign in to access scan history, detailed findings, OSINT reports, and administrative security monitoring based on your account role.</p>
        </div>
        <Link to="/register" className="cs-primary-cta">Create an account <ArrowRight size={18} /></Link>
      </section>

      <footer className="cs-footer">
        <Link to="/" className="cs-brand"><span className="cs-brand-icon"><ShieldCheck size={19} /></span><span>Cyber<span>Shield</span></span></Link>
        <p>Web-Based Vulnerability Detection &amp; Cybersecurity Risk Assessment System</p>
        <span>Developed by Muhammad Huzaifa Khan· © {new Date().getFullYear()} CyberShield. All rights reserved.</span>
      </footer>
    </main>
  );
}
