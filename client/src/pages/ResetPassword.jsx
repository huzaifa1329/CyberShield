
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  LockKeyhole,
  Eye,
  EyeOff,
  LoaderCircle,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";

import api from "../api/client";
import AuthLayout from "../components/auth/AuthLayout";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const validPassword =
    password.length >= 12 &&
    password.length <= 128 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!token) {
      setError("The reset link is missing its security token. Request a new link.");
      return;
    }

    if (!validPassword) {
      setError(
        "Password must contain 12–128 characters, including uppercase, lowercase, a number and a special character."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await api.post("/auth/password/reset", {
        token,
        password,
      });

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to reset your password. Request a new reset link and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="SECURE PASSWORD RESET"
      headline="Strengthen your account security."
      description="Choose a new password to restore access to your CyberShield security dashboard."
      footer="CYBERSHIELD · ACCOUNT PROTECTION"
    >
      <div className="auth-form-heading-icon">
        <LockKeyhole size={25} />
      </div>

      <h2 className="auth-form-title">
        {success ? "Password updated" : "Create new password"}
      </h2>

      <p className="auth-form-description">
        {success
          ? "Your password has been changed successfully. All previous sessions have been signed out."
          : "Choose a strong password that you have not used before."}
      </p>

      {error && (
        <div className="auth-error" role="alert">
          {error}
        </div>
      )}

      {success ? (
        <div className="auth-success" role="status">
          <ShieldCheck size={25} />
          <div>
            <strong>Your account is protected</strong>
            <p>
              Sign in again using your new password.
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="auth-form-group">
            <label className="auth-form-label" htmlFor="new-password">
              New password
            </label>

            <div className="auth-input-wrap">
              <input
                id="new-password"
                className="field auth-password-input"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your new password"
              />

              <button
                type="button"
                className="auth-password-toggle"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="auth-form-group">
            <label className="auth-form-label" htmlFor="confirm-password">
              Confirm new password
            </label>

            <div className="auth-input-wrap">
              <input
                id="confirm-password"
                className="field auth-password-input"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Re-enter your new password"
              />

              <button
                type="button"
                className="auth-password-toggle"
                onClick={() => setShowConfirmPassword((value) => !value)}
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
              >
                {showConfirmPassword
                  ? <EyeOff size={18} />
                  : <Eye size={18} />}
              </button>
            </div>
          </div>

          <p className="auth-password-hint">
            Minimum 12 characters with uppercase, lowercase, a number
            and a special character.
          </p>

          <button
            type="submit"
            disabled={loading || !token}
            className="auth-submit"
          >
            {loading ? (
              <>
                <LoaderCircle size={18} className="animate-spin" />
                Updating password...
              </>
            ) : (
              "Reset Password"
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
