"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Could not create account.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while creating account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-light-surface">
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
            Launch a verified website in minutes.
          </h1>
          <p className="font-body text-body-lg text-light-on-primary-container">
            Create your owner workspace to enter business facts, test all 15 templates, and preview
            drafts free before activating a test plan.
          </p>
        </div>

        <p className="font-body text-body-sm text-light-on-primary-container">
          No credit card required. Billing is in TEST MODE.
        </p>
      </aside>

      <main className="lg:col-span-7 flex items-center justify-center p-gutter-md sm:p-gutter-xl">
        <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Create your owner account
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Roles are assigned securely by the server.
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
              <label htmlFor="name" className="font-label text-label-md text-light-on-surface">
                Full name
              </label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Tariq Ahmed"
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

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
                placeholder="owner@business.com"
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="password" className="font-label text-label-md text-light-on-surface">
                Password (min 6 characters)
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center px-gutter-md py-gutter-sm bg-light-primary text-light-on-primary rounded font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 mt-gutter-xs"
            >
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="text-center font-body text-body-md text-light-on-surface-variant">
            Already have an account?{" "}
            <Link href="/login" className="font-label text-label-lg text-light-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
