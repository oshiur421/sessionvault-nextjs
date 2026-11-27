"use client";

import { useEffect, useRef, useState } from "react";
import { SESSIONS, buildRaw } from "./data";
import type { Session } from "./data";
import {
  getSupabaseBrowser,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import { logSignIn } from "@/lib/supabase/login-log";

type Theme = "paper" | "night";
type Tab = "recorder" | "sessions" | "merge";

const LS_SESSION = "sessionvault_session";
const LS_MODELS = "sessionvault_models_ready";
const LS_THEME = "sessionvault_theme";

function downloadFile(filename: string, text: string) {
  const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

function fmtTimer(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function SunIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5M21 12H9" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    </svg>
  );
}

function MicIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0M12 17v4" />
    </svg>
  );
}

export default function Home() {
  const [theme, setTheme] = useState<Theme>("paper");
  const [hydrated, setHydrated] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [modelsReady, setModelsReady] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [whisperPct, setWhisperPct] = useState(0);
  const [qwenPct, setQwenPct] = useState(0);
  const [tab, setTab] = useState<Tab>("recorder");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  // Password reset: true while the user arrived via a Supabase recovery
  // link and must choose a new password before signing in.
  const [resetMode, setResetMode] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [sessionTitle, setSessionTitle] = useState("");
  const [autoTitle, setAutoTitle] = useState(true);
  const [noteReady, setNoteReady] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);

  // Sessions are stateful (seeded from the sample data) so Stop can save a
  // new session and Delete can remove one; every count reads from here.
  const [sessions, setSessions] = useState<Session[]>(SESSIONS);
  const [lastSavedId, setLastSavedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Session | null>(null);

  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("All");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rawView, setRawView] = useState(false);
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const [mergeSelected, setMergeSelected] = useState<string[]>([
    "cis313-astar",
    "cis321-mapreduce",
  ]);
  const [mergeFilename, setMergeFilename] = useState(
    "2026-11-27_Merged_Notes.md"
  );
  const [mergePrompt, setMergePrompt] = useState(
    "Summarise these class notes for exam revision. Keep only what is in the notes."
  );
  const [copied, setCopied] = useState<string | null>(null);

  const dlTimer = useRef<number | null>(null);
  // Owns the recording interval so Stop can kill it immediately — the
  // saved duration must equal the timer shown at Stop, never drift past it.
  const timerRef = useRef<number | null>(null);

  // Restore saved session, models state and theme.
  // Real mode: the session comes from Supabase (cookies). Demo mode
  // (no Supabase env vars): the session comes from localStorage.
  useEffect(() => {
    let cancelled = false;
    let authSubscription: { unsubscribe: () => void } | null = null;
    try {
      const savedTheme = window.localStorage.getItem(LS_THEME);
      if (savedTheme === "night" || savedTheme === "paper") setTheme(savedTheme);
    } catch {
      // localStorage unavailable — keep the default theme.
    }
    let savedModels = false;
    try {
      savedModels = window.localStorage.getItem(LS_MODELS) === "1";
    } catch {
      // ignore
    }
    setModelsReady(savedModels);

    async function restore() {
      if (isSupabaseConfigured()) {
        const supabase = getSupabaseBrowser();
        if (!supabase) {
          setHydrated(true);
          return;
        }
        // A Supabase recovery link landed here (#access_token=...&type=recovery).
        // Show the set-new-password screen instead of signing straight in —
        // otherwise the link is spent without the password ever changing.
        if (window.location.hash.includes("type=recovery")) {
          setResetMode(true);
          setHydrated(true);
          return;
        }
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((event) => {
          if (event === "PASSWORD_RECOVERY") {
            setResetMode(true);
            setAuthed(false);
          }
        });
        authSubscription = subscription;
        const { data } = await supabase.auth.getSession();
        if (cancelled) return;
        if (data.session) {
          try {
            window.localStorage.setItem(LS_SESSION, "1");
          } catch {
            // ignore
          }
          setAuthed(true);
          if (!savedModels) setSetupOpen(true);
        }
      } else {
        let savedSession = false;
        try {
          savedSession = window.localStorage.getItem(LS_SESSION) === "1";
        } catch {
          // ignore
        }
        if (savedSession) {
          setAuthed(true);
          if (!savedModels) setSetupOpen(true);
        }
      }
      setHydrated(true);
    }
    void restore();
    return () => {
      cancelled = true;
      authSubscription?.unsubscribe();
    };
  }, []);

  // Recording timer. The interval id lives in timerRef so Stop can clear
  // it synchronously in the same tick (fixing the saved duration drifting
  // past the timer shown at Stop).
  useEffect(() => {
    if (!recording) return;
    timerRef.current = window.setInterval(
      () => setSeconds((s) => s + 1),
      1000,
    );
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      timerRef.current = null;
    };
  }, [recording]);

  // Model download simulation.
  useEffect(() => {
    if (!downloading) return;
    dlTimer.current = window.setInterval(() => {
      setWhisperPct((p) => {
        if (p < 100) return Math.min(100, p + 2);
        setQwenPct((q) => Math.min(100, q + 1));
        return p;
      });
    }, 120);
    return () => {
      if (dlTimer.current !== null) window.clearInterval(dlTimer.current);
    };
  }, [downloading]);

  useEffect(() => {
    if (whisperPct === 100 && qwenPct === 100 && downloading) {
      setDownloading(false);
    }
  }, [whisperPct, qwenPct, downloading]);

  function flashCopied(key: string) {
    setCopied(key);
    window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 1800);
  }

  function finishAuth() {
    try {
      window.localStorage.setItem(LS_SESSION, "1");
    } catch {
      // ignore
    }
    setAuthed(true);
    setTab("recorder");
    if (!modelsReady) setSetupOpen(true);
  }

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    // Demo mode — no Supabase configured, any email and password works.
    if (!isSupabaseConfigured()) {
      finishAuth();
      return;
    }
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setAuthError("Auth is not connected. Check your Supabase settings.");
      return;
    }
    setAuthBusy(true);
    try {
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });
        if (error) {
          setAuthError(error.message);
          return;
        }
        if (data.session && data.user) {
          // Email confirmation is off — signed in straight away.
          await logSignIn(supabase, data.user.id, data.user.email ?? email);
          finishAuth();
        } else {
          // Email confirmation is on — the user must confirm first.
          setAuthNotice(
            "Account created. Check your inbox to confirm your email, then sign in.",
          );
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) {
          setAuthError(error.message);
          return;
        }
        if (data.user) {
          await logSignIn(supabase, data.user.id, data.user.email ?? email);
        }
        finishAuth();
      }
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleForgotPassword() {
    setAuthError(null);
    setAuthNotice(null);
    if (!isSupabaseConfigured()) {
      setAuthNotice("Password reset needs real auth — connect Supabase first.");
      return;
    }
    if (!email.trim()) {
      setAuthError("Enter your email above first, then tap Forgot password?");
      return;
    }
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setAuthError("Auth is not connected. Check your Supabase settings.");
      return;
    }
    setAuthBusy(true);
    try {
      // No old password needed: Supabase emails a secure link, and the
      // link opens this app's set-new-password screen. redirectTo must be
      // allowlisted under Supabase Auth > URL Configuration > Redirect URLs.
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo: `${window.location.origin}/` },
      );
      if (error) {
        setAuthError(error.message);
        return;
      }
      setAuthNotice(
        "Reset link sent. Check your inbox and tap the link to choose a new password.",
      );
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    if (newPassword.length < 6) {
      setAuthError("Choose a password of at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setAuthError("The two passwords do not match.");
      return;
    }
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setAuthError("Auth is not connected. Check your Supabase settings.");
      return;
    }
    setAuthBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        setAuthError(error.message);
        return;
      }
      // Password changed. Drop the recovery session and its token from the
      // URL, then ask for a normal sign-in with the new password.
      try {
        await supabase.auth.signOut();
      } catch {
        // ignore — the local cleanup below still runs.
      }
      try {
        window.history.replaceState(null, "", window.location.pathname);
      } catch {
        // ignore
      }
      setResetMode(false);
      setNewPassword("");
      setConfirmPassword("");
      setPassword("");
      setAuthMode("signin");
      setAuthNotice("Password updated. Sign in with your new password.");
    } finally {
      setAuthBusy(false);
    }
  }

  function startDownload() {
    setWhisperPct(0);
    setQwenPct(0);
    setDownloading(true);
  }

  function finishSetup() {
    if (whisperPct !== 100 || qwenPct !== 100) return;
    try {
      window.localStorage.setItem(LS_MODELS, "1");
    } catch {
      // ignore
    }
    setModelsReady(true);
    setSetupOpen(false);
  }

  // Stop: freeze the timer first, then save the recording as a real session
  // immediately — title, subject, duration and filename all come from this
  // moment, so the saved note can never drift from what the timer showed.
  function stopRecording() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRecording(false);
    const dur = seconds;
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const title =
      sessionTitle.trim() ||
      (autoTitle ? "CIS313 — Auto-detected topic" : "New class recording");
    const code = title.match(/[A-Za-z]{2,}\d{3}/)?.[0] ?? null;
    const subject = code ?? "Class";
    const durationMin = Math.max(1, Math.round(dur / 60));
    const newSession: Session = {
      id: `rec-${now.getTime()}`,
      title,
      subject,
      category: "Class",
      date: dateStr,
      time: timeStr,
      duration: fmtTimer(dur),
      durationMin,
      filename: `${dateStr}_${timeStr.replace(":", "-")}_${subject.replace(/[^A-Za-z0-9]+/g, "-")}.md`,
      language: "Banglish",
      tokens: Math.max(150, Math.round(durationMin * 23)),
      summary:
        "Demo note — this recording was simulated in the design build. In the real app, Whisper transcribes the audio on the phone and Qwen turns the transcript into this note.",
      examHints: [
        {
          time: "00:00:00",
          text: "Demo hint — replace with the real transcript after recording.",
        },
      ],
      notes: [
        {
          heading: "Demo section",
          points: ["This note was created with Simulate AI summary."],
        },
      ],
      actions: ["Review this note after a real recording."],
    };
    setSessions((prev) => [newSession, ...prev]);
    setSelectedId(newSession.id);
    setLastSavedId(newSession.id);
    setNoteReady(true);
    setSummaryOpen(false);
  }

  // Simulate AI summary: generate and store the summary, hints, sections
  // and action items on the just-saved session only — never on a sample.
  function simulateSummary() {
    if (lastSavedId) {
      const target = sessions.find((s) => s.id === lastSavedId);
      if (target) {
        const durLabel = target.duration;
        setSessions((prev) =>
          prev.map((s) =>
            s.id === lastSavedId
              ? {
                  ...s,
                  summary: `Auto summary of "${target.title}" (${durLabel}, ${target.date}): the class covered the main topic end to end, with the key definitions, a worked example and the points the teacher repeated for the exam. In the real app this is written from the on-device transcript.`,
                  examHints: [
                    {
                      time: "00:00:10",
                      text: `Opening of "${target.title}" — the main topic and why it matters.`,
                    },
                    {
                      time: "00:00:30",
                      text: "Teacher repeated this definition twice — likely exam material.",
                    },
                  ],
                  notes: [
                    {
                      heading: "Main topic",
                      points: [
                        `Key points from "${target.title}", in the order they were taught.`,
                        "Definitions first, then the worked example from the board.",
                      ],
                    },
                    {
                      heading: "Worked example",
                      points: [
                        "Step-by-step trace as taught in class.",
                        "Common mistakes the teacher warned about.",
                      ],
                    },
                  ],
                  actions: [
                    "Re-read the summary and fill in any gaps from memory.",
                    "Practise the worked example once more before the next class.",
                  ],
                }
              : s,
          ),
        );
      }
    }
    setSummaryOpen(true);
    setNoteReady(true);
  }

  // Delete: remove the session from state everywhere at once. Nothing is
  // removed until this runs — the confirm sheet only sets deleteTarget.
  function confirmDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setSessions((prev) => prev.filter((s) => s.id !== id));
    setMergeSelected((prev) => prev.filter((mid) => mid !== id));
    if (selectedId === id) {
      setSelectedId(null);
      setRawView(false);
    }
    if (lastSavedId === id) setLastSavedId(null);
    setDeleteTarget(null);
  }

  function toggleTheme() {
    const next: Theme = theme === "paper" ? "night" : "paper";
    setTheme(next);
    try {
      window.localStorage.setItem(LS_THEME, next);
    } catch {
      // ignore
    }
  }

  async function handleLogout() {
    // Real mode: sign out of Supabase too, not just the local flag.
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseBrowser();
      try {
        await supabase?.auth.signOut();
      } catch {
        // ignore — still clear the local session below.
      }
    }
    try {
      window.localStorage.removeItem(LS_SESSION);
    } catch {
      // ignore
    }
    setRecording(false);
    setSeconds(0);
    setSetupOpen(false);
    setTab("recorder");
    setAuthed(false);
  }

  const selected: Session | null =
    sessions.find((s) => s.id === selectedId) ?? null;

  const lastSaved: Session | null =
    sessions.find((s) => s.id === lastSavedId) ?? null;

  const filtered = sessions.filter((s) => {
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      s.title.toLowerCase().includes(q) ||
      s.subject.toLowerCase().includes(q) ||
      s.filename.toLowerCase().includes(q);
    const matchesSubject =
      subjectFilter === "All" || s.subject === subjectFilter;
    return matchesQuery && matchesSubject;
  });

  const mergeTotalTokens = sessions
    .filter((s) => mergeSelected.includes(s.id))
    .reduce((sum, s) => sum + s.tokens, 0);

  // "Saved locally" size, computed from the actual notes on disk.
  const savedKB = Math.max(
    1,
    Math.round(
      sessions.reduce((sum, s) => sum + buildRaw(s).length, 0) / 1024,
    ),
  );

  // AI Setup progress: one overall number from the two download steps.
  // The popup shows only this — no model names or sizes anywhere in it.
  const overallPct = Math.round((whisperPct + qwenPct) / 2);
  const setupStatus = downloading
    ? overallPct === 100
      ? "Download complete"
      : "Downloading…"
    : overallPct === 100
      ? "Download complete"
      : "Not downloaded yet";

  const recordedTitle =
    sessionTitle.trim() ||
    (autoTitle ? "CIS313 — Auto-detected topic" : "Untitled session");

  const mergedMd = sessions
    .filter((s) => mergeSelected.includes(s.id))
    .map((s) => buildRaw(s))
    .join("\n\n---\n\n");

  // Before hydration, render the login screen (the default state) so the
  // first paint is never blank; the effect above then restores any saved
  // session and jumps straight to the Recorder.
  void hydrated;

  return (
    <div
      data-theme={theme}
      className="min-h-dvh bg-[#e9e2d3] text-[var(--text)] sm:bg-[#e9e2d3]"
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col border-x border-[var(--border)] bg-[var(--bg)] shadow-xl">
        {/* Top bar — wordmark + icon-only theme toggle (no text label). */}
        <header className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <span className="font-display text-[22px] font-bold tracking-tight">
            SessionVault
          </span>
          <div className="flex items-center gap-2">
            {authed ? (
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Log out"
                title="Log out"
                className="flex min-h-[28px] items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[var(--text)]"
              >
                <LogoutIcon />
              </button>
            ) : null}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "paper" ? "Switch to Night mode" : "Switch to Paper mode"
              }
              aria-pressed={theme === "night"}
              className="flex min-h-[28px] items-center gap-[5px] rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[var(--text)]"
            >
              <span className={theme === "paper" ? "" : "opacity-40"}>
                <SunIcon />
              </span>
              <span className="h-3 w-px bg-[var(--border)]" aria-hidden="true" />
              <span className={theme === "night" ? "" : "opacity-40"}>
                <MoonIcon />
              </span>
            </button>
          </div>
        </header>

        {!authed ? (
          /* ---------- Login (first screen only) ---------- */
          <main className="flex flex-1 flex-col justify-center px-5 py-10">
            <h1 className="font-display text-[30px] font-bold leading-tight">
              {resetMode
                ? "Set a new password"
                : authMode === "signup"
                  ? "Create your account"
                  : "Welcome back"}
            </h1>
            <p className="mt-2 text-[14px] leading-6 text-[var(--muted)]">
              {resetMode
                ? "Choose a new password for your SessionVault account."
                : authMode === "signup"
                  ? "Create a SessionVault account to record your classes and meetings."
                  : "Sign in to SessionVault to record your classes and meetings."}
            </p>
            <form
              onSubmit={resetMode ? handleResetPassword : handleAuth}
              className="mt-8 flex flex-col gap-4"
            >
              {resetMode ? (
                <>
                  <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                    New password
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Your new password"
                      autoComplete="new-password"
                      className="rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-3 text-[15px] font-normal outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                    Confirm new password
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat your new password"
                      autoComplete="new-password"
                      className="rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-3 text-[15px] font-normal outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
                    />
                  </label>
                </>
              ) : (
                <>
                  <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                    Email
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-3 text-[15px] font-normal outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                    Password
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Your password"
                      autoComplete={
                        authMode === "signup"
                          ? "new-password"
                          : "current-password"
                      }
                      className="rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-3 text-[15px] font-normal outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
                    />
                  </label>
                </>
              )}
              {authError ? (
                <p
                  role="alert"
                  className="rounded-xl border border-[#d93f28]/40 bg-[#d93f28]/10 px-3.5 py-2.5 text-[13px] leading-5 text-[#b3261e]"
                >
                  {authError}
                </p>
              ) : null}
              {authNotice ? (
                <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-[13px] leading-5 text-[var(--muted)]">
                  {authNotice}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={authBusy}
                className="mt-1 rounded-full bg-[var(--accent)] py-3.5 text-[15px] font-semibold text-white disabled:opacity-60"
              >
                {authBusy
                  ? resetMode
                    ? "Saving…"
                    : authMode === "signup"
                      ? "Creating account…"
                      : "Signing in…"
                  : resetMode
                    ? "Save new password"
                    : authMode === "signup"
                      ? "Create account"
                      : "Sign in"}
              </button>
              {resetMode ? (
                <button
                  type="button"
                  onClick={() => {
                    setResetMode(false);
                    setAuthError(null);
                    setAuthNotice(null);
                    try {
                      window.history.replaceState(
                        null,
                        "",
                        window.location.pathname,
                      );
                    } catch {
                      // ignore
                    }
                  }}
                  className="text-[13px] font-semibold text-[var(--accent)]"
                >
                  Back to sign in
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode(
                        authMode === "signin" ? "signup" : "signin",
                      );
                      setAuthError(null);
                      setAuthNotice(null);
                    }}
                    className="text-[13px] font-semibold text-[var(--accent)]"
                  >
                    {authMode === "signin"
                      ? "Need an account? Create one"
                      : "Already have an account? Sign in"}
                  </button>
                  {authMode === "signin" && isSupabaseConfigured() ? (
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      disabled={authBusy}
                      className="text-[13px] font-medium text-[var(--muted)] disabled:opacity-60"
                    >
                      Forgot password?
                    </button>
                  ) : null}
                </>
              )}
            </form>
            <p className="mt-4 text-center text-[12px] leading-5 text-[var(--muted)]">
              {isSupabaseConfigured()
                ? "Real auth is connected — accounts are stored in Supabase."
                : "Demo mode — any email and password works. Real auth is not connected yet."}
            </p>
            <p className="mt-8 text-center text-[12px] text-[var(--muted)]">
              On device · Nothing leaves your browser
            </p>
          </main>
        ) : (
          <>
            <main className="flex-1 px-4 pb-6 pt-5">
              {tab === "recorder" && (
                <section>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h1 className="font-display text-[26px] font-bold leading-tight">
                        Ready to capture
                      </h1>
                      <p className="mt-1.5 text-[13.5px] leading-6 text-[var(--muted)]">
                        Local capture. No upload. All processing happens on
                        your device.
                      </p>
                    </div>
                    {modelsReady && (
                      <span className="mt-1 shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--muted)]">
                        <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 align-middle" />
                        AI ready
                      </span>
                    )}
                  </div>

                  {/* Record button + timer */}
                  <div className="mt-6 flex flex-col items-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-7">
                    {recording ? (
                      <>
                        <span className="font-mono text-[34px] font-semibold tabular-nums">
                          {fmtTimer(seconds)}
                        </span>
                        <span className="mt-1 flex items-center gap-2 text-[13px] text-[var(--muted)]">
                          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--accent)]" />
                          Recording…
                        </span>
                        <button
                          type="button"
                          onClick={stopRecording}
                          className="mt-5 rounded-full bg-[var(--accent)] px-8 py-3 text-[15px] font-semibold text-white"
                        >
                          Stop &amp; save as .md
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setSeconds(0);
                            setNoteReady(false);
                            setSummaryOpen(false);
                            setRecording(true);
                          }}
                          className="flex h-20 w-20 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-lg"
                          aria-label="Start recording"
                        >
                          <MicIcon />
                        </button>
                        <span className="mt-4 text-[15px] font-semibold">
                          Start recording
                        </span>
                        <span className="mt-1 text-[12.5px] text-[var(--muted)]">
                          Tap to record your class or meeting
                        </span>
                      </>
                    )}
                  </div>

                  {/* Session title */}
                  <div className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                    <label className="text-[13px] font-semibold">
                      What should we call this session?
                    </label>
                    <input
                      type="text"
                      value={sessionTitle}
                      onChange={(e) => setSessionTitle(e.target.value)}
                      placeholder="e.g. CIS313 — A* Search"
                      className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-2.5 text-[14px] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
                    />
                    <label className="mt-3 flex cursor-pointer items-center gap-2 text-[13px] text-[var(--muted)]">
                      <input
                        type="checkbox"
                        checked={autoTitle}
                        onChange={(e) => setAutoTitle(e.target.checked)}
                        className="h-4 w-4 accent-[#d93f28]"
                      />
                      Auto-generate a title from the transcript
                    </label>
                    <p className="mt-3 border-t border-[var(--border)] pt-3 text-[13px] leading-5 text-[var(--muted)]">
                      Automatic subject detection — Class, Meeting or a
                      subject code
                    </p>
                    <p className="mt-2 text-[13px] leading-5 text-[var(--muted)]">
                      Mic &amp; language — Device mic · Banglish
                    </p>
                  </div>

                  {/* Post-record actions */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={!noteReady && !summaryOpen}
                      onClick={simulateSummary}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-[13.5px] font-semibold disabled:opacity-40"
                    >
                      Simulate AI summary
                    </button>
                    <button
                      type="button"
                      disabled={!noteReady}
                      onClick={() => {
                        setTab("sessions");
                        setSelectedId(
                          lastSavedId ?? sessions[0]?.id ?? null,
                        );
                      }}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-[13.5px] font-semibold disabled:opacity-40"
                    >
                      Open note
                    </button>
                    <button
                      type="button"
                      disabled={!noteReady || !lastSaved}
                      onClick={() =>
                        lastSaved &&
                        downloadFile(lastSaved.filename, buildRaw(lastSaved))
                      }
                      className="col-span-2 rounded-xl bg-[var(--text)] px-3 py-3 text-[13.5px] font-semibold text-[var(--bg)] disabled:opacity-40"
                    >
                      Download .md
                    </button>
                  </div>

                  {summaryOpen && (
                    <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                      <h2 className="font-display text-[17px] font-bold">
                        {lastSaved ? lastSaved.title : recordedTitle}
                      </h2>
                      <p className="mt-2 text-[13.5px] leading-6 text-[var(--muted)]">
                        {lastSaved
                          ? lastSaved.summary
                          : "Demo summary — in the real app, Whisper transcribes the audio on the phone and Qwen turns the transcript into a structured note with exam hints and action items."}
                      </p>
                    </div>
                  )}

                  <p className="mt-6 text-center text-[12px] text-[var(--muted)]">
                    On device · Nothing leaves your browser
                  </p>
                </section>
              )}

              {tab === "sessions" && (
                <section>
                  {selected ? (
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(null);
                          setRawView(false);
                        }}
                        className="text-[13.5px] font-semibold text-[var(--accent)]"
                      >
                        ← All sessions
                      </button>
                      <h1 className="font-display mt-3 text-[22px] font-bold leading-snug">
                        {selected.title}
                      </h1>
                      <p className="mt-1.5 font-mono text-[12px] text-[var(--muted)]">
                        {selected.filename}
                      </p>

                      <div className="mt-4 flex gap-2">
                        <div className="flex flex-1 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1">
                          <button
                            type="button"
                            onClick={() => setRawView(false)}
                            className={`flex-1 rounded-full py-1.5 text-[12.5px] font-semibold ${
                              !rawView
                                ? "bg-[var(--text)] text-[var(--bg)]"
                                : "text-[var(--muted)]"
                            }`}
                          >
                            Formatted
                          </button>
                          <button
                            type="button"
                            onClick={() => setRawView(true)}
                            className={`flex-1 rounded-full py-1.5 text-[12.5px] font-semibold ${
                              rawView
                                ? "bg-[var(--text)] text-[var(--bg)]"
                                : "text-[var(--muted)]"
                            }`}
                          >
                            Raw .md
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            if (await copyText(buildRaw(selected)))
                              flashCopied("copy-" + selected.id);
                          }}
                          className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-[12.5px] font-semibold"
                        >
                          {copied === "copy-" + selected.id
                            ? "Copied"
                            : "Copy .md"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadFile(selected.filename, buildRaw(selected))
                          }
                          className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-[12.5px] font-semibold"
                        >
                          Download .md
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(selected)}
                          aria-label={`Delete ${selected.title}`}
                          title="Delete this session"
                          className="flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[var(--muted)]"
                        >
                          <TrashIcon />
                        </button>
                      </div>

                      {rawView ? (
                        <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 font-mono text-[12px] leading-5">
                          {buildRaw(selected)}
                        </pre>
                      ) : (
                        <>
                          <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-[13px]">
                            <div>
                              <p className="text-[var(--muted)]">Date</p>
                              <p className="font-medium">{selected.date}</p>
                            </div>
                            <div>
                              <p className="text-[var(--muted)]">Time</p>
                              <p className="font-medium">{selected.time}</p>
                            </div>
                            <div>
                              <p className="text-[var(--muted)]">Category</p>
                              <p className="font-medium">
                                {selected.category}
                              </p>
                            </div>
                            <div>
                              <p className="text-[var(--muted)]">Duration</p>
                              <p className="font-medium">
                                {selected.duration}
                              </p>
                            </div>
                            <div>
                              <p className="text-[var(--muted)]">Subject</p>
                              <p className="font-medium">{selected.subject}</p>
                            </div>
                            <div>
                              <p className="text-[var(--muted)]">Language</p>
                              <p className="font-medium">
                                {selected.language}
                              </p>
                            </div>
                          </div>

                          <h2 className="font-display mt-5 text-[17px] font-bold">
                            Summary
                          </h2>
                          <p className="mt-1.5 text-[13.5px] leading-6 text-[var(--muted)]">
                            {selected.summary}
                          </p>

                          {selected.examHints.length > 0 && (
                            <div className="mt-4 rounded-2xl border-l-4 border-[var(--hint-border)] bg-[var(--hint-bg)] p-4">
                              <h2 className="font-display text-[16px] font-bold text-[var(--accent)]">
                                Exam hints and key takeaways
                              </h2>
                              <ul className="mt-2 flex flex-col gap-2.5">
                                {selected.examHints.map((h) => (
                                  <li
                                    key={h.time}
                                    className="text-[13.5px] leading-5"
                                  >
                                    <span className="font-mono text-[12px] text-[var(--accent)]">
                                      {h.time}
                                    </span>{" "}
                                    — {h.text}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          <h2 className="font-display mt-5 text-[17px] font-bold">
                            Structured notes
                          </h2>
                          {selected.notes.map((n) => (
                            <div key={n.heading} className="mt-3">
                              <h3 className="text-[14px] font-semibold">
                                {n.heading}
                              </h3>
                              <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-[13.5px] leading-6 text-[var(--muted)]">
                                {n.points.map((p) => (
                                  <li key={p}>{p}</li>
                                ))}
                              </ul>
                            </div>
                          ))}

                          <h2 className="font-display mt-5 text-[17px] font-bold">
                            Action items
                          </h2>
                          <ul className="mt-2 flex flex-col gap-2">
                            {selected.actions.map((a, i) => {
                              const key = `${selected.id}:${i}`;
                              return (
                                <li key={key}>
                                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-[13.5px] leading-5">
                                    <input
                                      type="checkbox"
                                      checked={!!checked[key]}
                                      onChange={(e) =>
                                        setChecked((c) => ({
                                          ...c,
                                          [key]: e.target.checked,
                                        }))
                                      }
                                      className="mt-0.5 h-4 w-4 shrink-0 accent-[#d93f28]"
                                    />
                                    <span
                                      className={
                                        checked[key]
                                          ? "text-[var(--muted)] line-through"
                                          : ""
                                      }
                                    >
                                      {a}
                                    </span>
                                  </label>
                                </li>
                              );
                            })}
                          </ul>
                        </>
                      )}
                    </div>
                  ) : (
                    <div>
                      <h1 className="font-display text-[26px] font-bold leading-tight">
                        Sessions
                      </h1>
                      <div className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5">
                        <span className="text-[var(--muted)]" aria-hidden="true">
                          ⌕
                        </span>
                        <input
                          type="search"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder="Search"
                          className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-[var(--muted)]"
                        />
                        <kbd className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--muted)]">
                          ⌘K
                        </kbd>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {[
                          { label: "All", count: sessions.length },
                          {
                            label: "CIS313",
                            count: sessions.filter(
                              (s) => s.subject === "CIS313"
                            ).length,
                          },
                          {
                            label: "CIS321",
                            count: sessions.filter(
                              (s) => s.subject === "CIS321"
                            ).length,
                          },
                          {
                            label: "Meetings",
                            count: sessions.filter(
                              (s) => s.subject === "Meetings"
                            ).length,
                          },
                        ].map((chip) => (
                          <button
                            key={chip.label}
                            type="button"
                            onClick={() => setSubjectFilter(chip.label)}
                            className={`rounded-full border px-3 py-1.5 text-[12.5px] font-semibold ${
                              subjectFilter === chip.label
                                ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                                : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                            }`}
                          >
                            {chip.label} {chip.count}
                          </button>
                        ))}
                      </div>
                      <ul className="mt-4 flex flex-col gap-2.5">
                        {filtered.map((s) => (
                          <li
                            key={s.id}
                            className="flex items-stretch gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedId(s.id);
                                setRawView(false);
                              }}
                              className="min-w-0 flex-1 p-4 text-left"
                            >
                              <span className="font-display block text-[16px] font-bold leading-snug">
                                {s.title}
                              </span>
                              <span className="mt-1 block text-[12.5px] text-[var(--muted)]">
                                {s.subject} · {s.category} · {s.duration} ·{" "}
                                {s.date}
                              </span>
                              <span className="mt-1.5 block font-mono text-[11.5px] text-[var(--muted)]">
                                {s.filename}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(s)}
                              aria-label={`Delete ${s.title}`}
                              title="Delete this session"
                              className="mr-2 flex w-9 shrink-0 items-center justify-center self-center text-[var(--muted)]"
                            >
                              <TrashIcon />
                            </button>
                          </li>
                        ))}
                        {filtered.length === 0 && (
                          <li className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-center text-[13.5px] text-[var(--muted)]">
                            No sessions match your search.
                          </li>
                        )}
                      </ul>
                      <p className="mt-5 text-center text-[12px] text-[var(--muted)]">
                        Saved locally — {sessions.length} files · {savedKB}{" "}
                        KB
                      </p>
                    </div>
                  )}
                </section>
              )}

              {tab === "merge" && (
                <section>
                  <h1 className="font-display text-[26px] font-bold leading-tight">
                    Merge for AI
                  </h1>
                  <p className="mt-1.5 text-[13.5px] leading-6 text-[var(--muted)]">
                    Merge notes into a single file for pasting into ChatGPT,
                    Claude or Gemini.
                  </p>

                  <ul className="mt-4 flex flex-col gap-2.5">
                    {sessions.map((s) => {
                      const on = mergeSelected.includes(s.id);
                      return (
                        <li key={s.id}>
                          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                            <input
                              type="checkbox"
                              checked={on}
                              onChange={(e) =>
                                setMergeSelected((prev) =>
                                  e.target.checked
                                    ? [...prev, s.id]
                                    : prev.filter((id) => id !== s.id)
                                )
                              }
                              className="h-4 w-4 shrink-0 accent-[#d93f28]"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[14px] font-semibold">
                                {s.title}
                              </span>
                              <span className="block text-[12px] text-[var(--muted)]">
                                {s.duration} · {s.date}
                              </span>
                            </span>
                            <span className="shrink-0 font-mono text-[12px] text-[var(--muted)]">
                              ~{s.tokens.toLocaleString()} tokens
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>

                  <label className="mt-5 block text-[13px] font-semibold">
                    Combined filename
                    <input
                      type="text"
                      value={mergeFilename}
                      onChange={(e) => setMergeFilename(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-2.5 font-mono text-[13px] font-normal outline-none focus:border-[var(--accent)]"
                    />
                  </label>
                  <label className="mt-4 block text-[13px] font-semibold">
                    Prompt
                    <textarea
                      value={mergePrompt}
                      onChange={(e) => setMergePrompt(e.target.value)}
                      rows={3}
                      className="mt-1.5 w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-2.5 text-[13.5px] font-normal leading-6 outline-none focus:border-[var(--accent)]"
                    />
                  </label>

                  <p className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-[13.5px] font-semibold">
                    Estimated total tokens: ~
                    {mergeTotalTokens.toLocaleString()} tokens
                  </p>

                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={mergeSelected.length === 0}
                      onClick={async () => {
                        const text = `${mergePrompt}\n\n${mergedMd}`;
                        if (await copyText(text)) flashCopied("merge");
                      }}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-[13.5px] font-semibold disabled:opacity-40"
                    >
                      {copied === "merge" ? "Copied" : "Copy merged .md"}
                    </button>
                    <button
                      type="button"
                      disabled={mergeSelected.length === 0}
                      onClick={() =>
                        downloadFile(
                          mergeFilename.trim() || "Merged_Notes.md",
                          `${mergePrompt}\n\n${mergedMd}`
                        )
                      }
                      className="rounded-xl bg-[var(--text)] px-3 py-3 text-[13.5px] font-semibold text-[var(--bg)] disabled:opacity-40"
                    >
                      Download merged .md
                    </button>
                  </div>
                </section>
              )}
            </main>

            {/* Bottom nav — exactly three tabs. */}
            <nav className="sticky bottom-0 border-t border-[var(--border)] bg-[var(--surface)]">
              <div className="grid grid-cols-3">
                {(
                  [
                    { id: "recorder", label: "Recorder" },
                    { id: "sessions", label: `Sessions ${sessions.length}` },
                    { id: "merge", label: `Merge for AI ${mergeSelected.length}` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      if (item.id !== "sessions") setSelectedId(null);
                    }}
                    className={`py-3.5 text-[13px] font-semibold ${
                      tab === item.id
                        ? "text-[var(--accent)]"
                        : "text-[var(--muted)]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </nav>
          </>
        )}

        {/* ---------- AI Setup popup (first launch only) ---------- */}
        {authed && setupOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="AI Setup"
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center"
          >
            <div className="w-full max-w-[400px] rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl sm:rounded-3xl">
              <h2 className="font-display text-[22px] font-bold">
                AI Setup
              </h2>

              <div className="mt-4 flex items-center justify-between text-[13.5px]">
                <span className="text-[var(--muted)]">{setupStatus}</span>
                <span className="font-mono text-[12px] text-[var(--muted)]">
                  {overallPct}%
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--border)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-all"
                  style={{ width: `${overallPct}%` }}
                />
              </div>

              {whisperPct === 100 && qwenPct === 100 ? (
                <button
                  type="button"
                  onClick={finishSetup}
                  className="mt-4 w-full rounded-full bg-[var(--accent)] py-3.5 text-[15px] font-semibold text-white"
                >
                  Continue
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startDownload}
                  disabled={downloading}
                  className="mt-4 w-full rounded-full bg-[var(--accent)] py-3.5 text-[15px] font-semibold text-white disabled:opacity-60"
                >
                  {downloading ? "Downloading models…" : "Download models"}
                </button>
              )}
            </div>
          </div>
        )}
        {/* ---------- Delete session confirm ---------- */}
        {deleteTarget && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Delete this session?"
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center"
            onClick={() => setDeleteTarget(null)}
          >
            <div
              className="w-full max-w-[400px] rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl sm:rounded-3xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="font-display text-[22px] font-bold">
                Delete this session?
              </h2>
              <p className="mt-2 text-[13.5px] leading-6 text-[var(--muted)]">
                &ldquo;{deleteTarget.title}&rdquo; ({deleteTarget.filename})
                will be removed from this device. This cannot be undone.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] py-3 text-[15px] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="rounded-full bg-[var(--accent)] py-3 text-[15px] font-semibold text-white"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
