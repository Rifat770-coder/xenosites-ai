"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("elena@harborhearth.co");
  const [password, setPassword] = useState("password123");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Sign in failed.");
        return;
      }
      if (data.user?.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string, demoPw: string) {
    setEmail(demoEmail);
    setPassword(demoPw);
    setError(null);
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-light-surface">
      {/* Left Brand & Value Column */}
      <aside className="lg:col-span-5 bg-light-primary text-light-on-primary p-gutter-xl lg:p-section flex flex-col justify-between gap-gutter-xl">
        <Link href="/" className="flex items-center gap-gutter-sm self-start">
          <div className="w-9 h-9 rounded bg-light-on-primary text-light-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              deployed_code
            </span>
          </div>
          <span className="font-headline text-headline-md">XenoSites AI</span>
        </Link>

        <div className="flex flex-col gap-gutter-lg max-w-md">
          <h1 className="font-headline text-headline-lg text-balance">
            Your website, written from your facts. Nothing is invented.
          </h1>
          <p className="font-body text-body-lg text-light-on-primary-container text-pretty">
            Every headline, menu price, and opening hour comes straight from your business intake.
            You review and approve every revision before it goes live.
          </p>

          <ul className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-primary-container">
            <li className="flex items-center gap-gutter-sm font-body text-body-md">
              <span
                className="material-symbols-outlined text-title-md text-light-on-primary-container"
                aria-hidden="true"
              >
                check_circle
              </span>
              <span>Automated quality inspector catches mismatched phone numbers &amp; prices</span>
            </li>
            <li className="flex items-center gap-gutter-sm font-body text-body-md">
              <span
                className="material-symbols-outlined text-title-md text-light-on-primary-container"
                aria-hidden="true"
              >
                check_circle
              </span>
              <span>Bilingual English and Bangla (বাংলা) site generation</span>
            </li>
          </ul>
        </div>

        <p className="font-body text-body-sm text-light-on-primary-container">
          Multi-tenant WaaS · Server-enforced roles &amp; immutable snapshot publishing.
        </p>
      </aside>

      {/* Right Auth Form Column */}
      <main className="lg:col-span-7 flex items-center justify-center p-gutter-md sm:p-gutter-xl">
        <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Sign in to your workspace
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Enter your email and password to manage your sites.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-gutter-md rounded bg-light-error-container text-light-on-error-container font-body text-body-md"
            >
              {error}
            </div>
          )}

          <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="email" className="font-label text-label-md text-light-on-surface">
                Email address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@business.com"
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="password" className="font-label text-label-md text-light-on-surface">
                Password
              </label>
              <div className="relative flex items-center">
                <input
                  id="password"
                  type={showPw ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-gutter-md py-gutter-sm pr-10 bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  className="absolute right-3 text-light-on-surface-variant hover:text-light-on-surface"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {showPw ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container disabled:opacity-60 mt-gutter-xs"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          {/* Seeded Demo Accounts Selector */}
          <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface">
              Seeded demo accounts (click to fill)
            </span>
            <div className="flex flex-wrap gap-gutter-xs">
              <button
                type="button"
                onClick={() => fillDemo("elena@harborhearth.co", "password123")}
                className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md text-light-on-surface hover:border-light-primary"
              >
                Owner 1 (Elena · Pro)
              </button>
              <button
                type="button"
                onClick={() => fillDemo("rafiq@dhakaclean.bd", "password123")}
                className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md text-light-on-surface hover:border-light-primary"
              >
                Owner 2 (Rafiq · Basic)
              </button>
              <button
                type="button"
                onClick={() => fillDemo("admin@xenosites.ai", "admin123")}
                className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md text-light-on-surface hover:border-light-primary"
              >
                Platform Admin
              </button>
            </div>
          </div>

          <p className="text-center font-body text-body-md text-light-on-surface-variant">
            New here?{" "}
            <Link href="/signup" className="font-label text-label-lg text-light-primary hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
