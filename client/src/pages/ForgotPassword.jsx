
import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft, LoaderCircle, ShieldCheck } from "lucide-react";
import api from "../api/client";
import AuthLayout from "../components/auth/AuthLayout";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess(false);
    setLoading(true);

    try {
      await api.post("/auth/password/forgot", {
        email: email.trim().toLowerCase(),
      });

      setSuccess(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to process your request. Please try again later."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="ACCOUNT RECOVERY"
      headline="Regain access. Stay protected."
      description="Recover access to your CyberShield account through a secure, time-limited password reset link."
      footer="CYBERSHIELD · SECURE ACCOUNT RECOVERY"
    >
      <div className="auth-form-heading-icon">
        <Mail size={25} />
      </div>

      <h2 className="auth-form-title">Forgot password?</h2>

      <p className="auth-form-description">
        Enter the email address associated with your account.
        We'll send you a secure password reset link if an account exists.
      </p>

      {error && (
        <div className="auth-error" role="alert">
          {error}
        </div>
      )}

      {success ? (
        <div className="auth-success" role="status">
          <ShieldCheck size={24} />
          <div>
            <strong>Check your inbox</strong>
            <p>
              If an account exists for that email address, a password
              reset link has been sent. The link expires in 15 minutes.
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="auth-form-group">
            <label className="auth-form-label" htmlFor="forgot-email">
              Email address
            </label>

            <input
              id="forgot-email"
              className="field"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="auth-submit"
          >
            {loading ? (
              <>
                <LoaderCircle size={18} className="animate-spin" />
                Sending request...
              </>
            ) : (
              "Send Reset Link"
            )}
          </button>
        </form>
      )}

      <p className="auth-switch">
        <Link to="/login">
          <ArrowLeft
            size={14}
            style={{ display: "inline", verticalAlign: "middle", marginRight: 6 }}
          />
          Back to Sign In
        </Link>
      </p>
    </AuthLayout>
  );
}
