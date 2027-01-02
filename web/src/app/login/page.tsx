"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import Logo from "@/components/Logo";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await api.post("/auth/login", { email, password });
      localStorage.setItem("token", res.data.token);
      router.push("/");
    } catch {
      setError("Invalid email or password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex-1 w-full flex items-center justify-center px-[18px] py-16">
      <div className="w-full max-w-[420px]">
        <div className="mb-3">
          <Logo size="full" />
        </div>
        <p className="text-mute text-lg mb-8">Your card catalogue for spaced repetition.</p>

        <div className="rc-card rc-tabbed mt-12" style={{ "--k": "var(--accent)" } as React.CSSProperties}>
          <div className="rc-card-tab" style={{ color: "var(--on-accent)" }}>Sign in</div>
          <div className="rc-card-head text-card-mute font-typed">Sign in to continue studying</div>

          <form onSubmit={handleLogin} className="p-6 space-y-5">
            <div>
              <label htmlFor="email" className="rc-label">Email</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rc-field"
                placeholder="you@example.com"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="rc-label">Password</label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="rc-field"
                placeholder="••••••••"
                required
              />
            </div>

            {error && (
              <p className="rc-error" role="alert">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="rc-btn rc-btn-primary w-full py-3 text-[17px]"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
