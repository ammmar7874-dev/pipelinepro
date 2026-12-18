"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { DEMO_USER } from "@/lib/seed";
import { img } from "@/components/fx";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [shake, setShake] = useState(0);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (email.trim().toLowerCase() === DEMO_USER.email && password === DEMO_USER.password) {
      localStorage.setItem("pipelinepro-auth", "demo");
      router.push("/dashboard");
    } else {
      setError("That does not match the demo account below. Use the one-click fill, then sign in.");
      setShake((s) => s + 1);
    }
  };

  return (
    <main className="auth-wrap">
      <div className="auth-photo" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img("1552664730-d307ca884978", 1400)} alt="" />
        <div className="cap">
          <b>$333,380 on the board</b>
          <span>Two hot deals close before New Year. The floor is waiting.</span>
        </div>
      </div>

      <div className="auth-side">
        <div className="auth-card" key={shake} style={shake ? undefined : undefined}>
          <div className={shake ? "shake" : undefined}>
            <Link href="/" className="logo"><span className="logo-mark">P</span>PipelinePro</Link>
            <h1>Back to the <span className="serif-it">floor.</span></h1>
            <p className="muted" style={{ margin: 0, fontWeight: 600 }}>
              Sign in as Dana Whitfield, sales manager.
            </p>

            <div className="demo-box">
              <b>Demo account</b><br />
              Email: <code>{DEMO_USER.email}</code><br />
              Password: <code>{DEMO_USER.password}</code><br />
              <button type="button" className="btn btn-ink btn-sm" style={{ marginTop: ".7rem" }}
                onClick={() => { setEmail(DEMO_USER.email); setPassword(DEMO_USER.password); setError(""); }}>
                Fill demo credentials <span className="arr">↓</span>
              </button>
            </div>

            <form onSubmit={submit}>
              <div className="field">
                <label htmlFor="email">Email</label>
                <input id="email" type="email" autoComplete="email" value={email}
                  onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" required />
              </div>
              <div className="field">
                <label htmlFor="password">Password</label>
                <input id="password" type="password" autoComplete="current-password" value={password}
                  onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
              </div>
              {error && <p role="alert" className="err">{error}</p>}
              <button className="btn btn-red" type="submit" style={{ width: "100%", justifyContent: "center" }}>
                Sign in to PipelinePro <span className="arr">→</span>
              </button>
            </form>
            <p className="small muted" style={{ marginTop: "1.1rem", fontWeight: 600 }}>
              Demo mode runs entirely in your browser with seeded data — no account is
              created and nothing is sent anywhere.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
