
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LockKeyhole,
  Eye,
  EyeOff,
  LoaderCircle,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import AuthLayout from "../components/auth/AuthLayout";

export default function Login() {
  const { login, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      navigate(
        user.role === "admin" ? "/admin" : "/dashboard",
        { replace: true }
      );
    }
  }, [authLoading, user, navigate]);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const result = await login(form);

      const authenticatedUser = result.user;

      if (authenticatedUser.role === "admin") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Login failed. Please check your credentials and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#101318] text-gray-400">
        Checking authentication...
      </div>
    );
  }

  return (
    <AuthLayout
      eyebrow="SECURITY OPERATIONS CENTER"
      headline="Secure your digital presence."
      description="Assess website security configurations, inspect TLS certificates, identify risks, and generate detailed security reports."
    >
      <div className="auth-form-heading-icon">
        <LockKeyhole size={25} />
      </div>

      <h2 className="auth-form-title">Welcome back</h2>

      <p className="auth-form-description">
        Sign in to access your CyberShield workspace.
      </p>

      <div className="mb-6 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-[#2a323e] bg-[#171c24] p-3">
          <UserRound size={20} className="mb-2 text-blue-400" />
          <p className="text-sm font-semibold text-white">
            User Access
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Security scans and reports
          </p>
        </div>

        <div className="rounded-xl border border-[#2a323e] bg-[#171c24] p-3">
          <ShieldCheck size={20} className="mb-2 text-[#f25c2a]" />
          <p className="text-sm font-semibold text-white">
            Admin Access
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Platform administration
          </p>
        </div>
      </div>

      <p className="mb-5 text-xs text-gray-500">
        Both roles use the same login form. Your account role
        determines which workspace opens after sign-in.
      </p>

      <form onSubmit={handleSubmit}>
        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <div className="auth-form-group">
          <label
            className="auth-form-label"
            htmlFor="login-email"
          >
            Email address
          </label>

          <input
            id="login-email"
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
          <div className="auth-password-label-row">
            <label
              className="auth-form-label"
              htmlFor="login-password"
            >
              Password
            </label>

            <Link
              to="/forgot-password"
              className="auth-forgot-link"
            >
              Forgot password?
            </Link>
          </div>

          <div className="auth-input-wrap">
            <input
              id="login-password"
              className="field auth-password-input"
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              required
              value={form.password}
              onChange={updateField}
              placeholder="Enter your password"
            />

            <button
              type="button"
              className="auth-password-toggle"
              onClick={() =>
                setShowPassword((value) => !value)
              }
              aria-label={
                showPassword ? "Hide password" : "Show password"
              }
            >
              {showPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="auth-submit"
        >
          {loading ? (
            <>
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
              Signing in...
            </>
          ) : (
            "Sign In"
          )}
        </button>

        <p className="auth-switch">
          Don't have an account?{" "}
          <Link to="/register">Create account</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
