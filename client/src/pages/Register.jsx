
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "../components/auth/AuthLayout";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await register(form);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="PROTECT · DETECT · ASSESS"
      headline="Build a stronger security posture."
      description="Create your CyberShield account to run authorized website assessments, inspect security configurations and manage your security findings."
      footer="CYBERSHIELD · SECURITY PLATFORM"
    >
      <div className="auth-form-heading-icon">
        <UserPlus size={25} />
      </div>

      <h2 className="auth-form-title">Create account</h2>
      <p className="auth-form-description">
        Register to access the CyberShield security platform.
      </p>

      <form onSubmit={handleSubmit}>
        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <div className="auth-form-group">
          <label className="auth-form-label" htmlFor="register-name">
            Full name
          </label>

          <input
            id="register-name"
            className="field"
            type="text"
            name="fullName"
            autoComplete="name"
            required
            minLength={2}
            value={form.fullName}
            onChange={updateField}
            placeholder="Enter your full name"
          />
        </div>

        <div className="auth-form-group">
          <label className="auth-form-label" htmlFor="register-email">
            Email address
          </label>

          <input
            id="register-email"
            className="field"
            type="email"
            name="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={updateField}
            placeholder="name@example.com"
          />
        </div>

        <div className="auth-form-group">
          <label className="auth-form-label" htmlFor="register-password">
            Password
          </label>

          <div className="auth-input-wrap">
            <input
              id="register-password"
              className="field auth-password-input"
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="new-password"
              required
              minLength={12}
              value={form.password}
              onChange={updateField}
              placeholder="Create a strong password"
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

        <p className="auth-password-hint">
          Use at least 12 characters, including uppercase, lowercase,
          a number and a special character.
        </p>

        <button
          type="submit"
          disabled={loading}
          className="auth-submit"
        >
          {loading ? (
            <>
              <LoaderCircle size={18} className="animate-spin" />
              Creating account...
            </>
          ) : (
            "Create Account"
          )}
        </button>

        <p className="auth-switch">
          Already registered?{" "}
          <Link to="/login">Sign in</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
