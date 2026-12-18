"use client";
import {
  useEffect, useRef, useState,
  type CSSProperties, type ReactNode,
} from "react";

/* ---------- scroll reveal ---------- */
export function Reveal({
  children, delay = 0, variant = "reveal", className = "", style,
}: {
  children: ReactNode;
  delay?: number;
  variant?: "reveal" | "reveal-l" | "reveal-r";
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { setInView(true); io.disconnect(); } }),
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={`${variant}${inView ? " in" : ""} ${className}`}
      style={{ transitionDelay: `${delay}ms`, ...style }}
    >
      {children}
    </div>
  );
}

/* ---------- animated counter ---------- */
export function CountUp({
  value, prefix = "", suffix = "", duration = 1500, className = "",
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(0);
  const started = useRef(false);
  const displayRef = useRef(0);
  const rafRef = useRef(0);

  const animateTo = (target: number, dur: number) => {
    const from = displayRef.current;
    const t0 = performance.now();
    cancelAnimationFrame(rafRef.current);
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 4);
      const v = Math.round(from + (target - from) * eased);
      displayRef.current = v;
      setDisplay(v);
      if (p < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { displayRef.current = value; setDisplay(value); started.current = true; return; }
    if (started.current) { animateTo(value, 650); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting || started.current) return;
        started.current = true;
        animateTo(value, duration);
        io.disconnect();
      });
    }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration]);

  return (
    <span ref={ref} className={`num-tab ${className}`}>
      {prefix}{display.toLocaleString("en-US")}{suffix}
    </span>
  );
}

/* ---------- toast (custom-event based, mounted once in layout) ---------- */
export interface ToastAction { label: string; onAction: () => void }

export function showToast(message: string, action?: ToastAction) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("pipelinepro-toast", { detail: { message, action } }));
  }
}

export function Toaster() {
  const [toasts, setToasts] = useState<{ id: number; msg: string; action?: ToastAction }[]>([]);
  useEffect(() => {
    const onToast = (e: Event) => {
      const detail = (e as CustomEvent<{ message: string; action?: ToastAction } | string>).detail;
      const msg = typeof detail === "string" ? detail : detail.message;
      const action = typeof detail === "string" ? undefined : detail.action;
      const id = Date.now() + Math.random();
      setToasts((t) => [...t.slice(-2), { id, msg, action }]);
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), action ? 5200 : 2900);
    };
    window.addEventListener("pipelinepro-toast", onToast);
    return () => window.removeEventListener("pipelinepro-toast", onToast);
  }, []);
  return (
    <div className="toaster" aria-live="polite">
      {toasts.map((t) => (
        <div className="toast" key={t.id}>
          <span className="tick">✓</span>{t.msg}
          {t.action && (
            <button className="toast-action" onClick={() => {
              t.action?.onAction();
              setToasts((cur) => cur.filter((x) => x.id !== t.id));
            }}>{t.action.label}</button>
          )}
        </div>
      ))}
    </div>
  );
}

/* ---------- animated check button ---------- */
export function CheckButton({
  done, label, onToggle,
}: {
  done: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className={`check-btn${done ? " done" : ""}`}
      aria-pressed={done}
      aria-label={label}
      onClick={onToggle}
    >
      <svg viewBox="0 0 20 20" fill="none" aria-hidden>
        <path d="M3.5 10.5 L8 15 L16.5 5" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

/* ---------- unsplash helper ---------- */
export const img = (id: string, w = 1200) =>
  `https://images.unsplash.com/photo-${id}?q=80&w=${w}&auto=format&fit=crop`;
