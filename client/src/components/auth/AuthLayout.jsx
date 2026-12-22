
import { ShieldCheck } from "lucide-react";
import "./AuthLayout.css";

export default function AuthLayout({
  eyebrow,
  headline,
  description,
  footer = "CYBERSHIELD · WEB SECURITY ASSESSMENT",
  children,
}) {
  return (
    <main className="auth-shell">
      <section className="auth-visual">
        <video
          className="auth-video"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
        >
          <source
            src="/videos/cybershield-auth-bg.mp4"
            type="video/mp4"
          />
        </video>

        <div className="auth-video-overlay" />
        <div className="auth-grid-overlay" />

        <div className="auth-brand">
          <div className="auth-brand-icon">
            <ShieldCheck size={27} strokeWidth={2.2} />
          </div>
          <div>
            <span className="auth-brand-name">CyberShield</span>
            <span className="auth-brand-caption">SECURITY CENTER</span>
          </div>
        </div>

        <div className="auth-visual-content">
          <div className="auth-eyebrow">
            <span className="auth-eyebrow-dot" />
            {eyebrow}
          </div>

          <h1>{headline}</h1>

          <p>{description}</p>

          <div className="auth-visual-status">
            <span className="auth-status-indicator" />
            SECURITY ASSESSMENT PLATFORM
          </div>
        </div>

        <div className="auth-visual-footer">
          <span>{footer}</span>
          <span className="auth-footer-line" />
          <span>EST. CYBERSECURITY</span>
        </div>
      </section>

      <section className="auth-form-section">
        <div className="auth-form-glow" />
        <div className="auth-form-container">
          <div className="auth-mobile-brand">
            <div className="auth-brand-icon">
              <ShieldCheck size={25} />
            </div>
            <span className="auth-brand-name">CyberShield</span>
          </div>

          {children}
        </div>

        <div className="auth-copyright">
          Protected access · CyberShield Security Center
        </div>
      </section>
    </main>
  );
}
