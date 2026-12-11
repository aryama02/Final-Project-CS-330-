import { useEffect, useState } from "react";
import { api, ApiError } from "./api";
import { NorseLogo } from "./components/NorseLogo";
import AuthPage from "./pages/AuthPage";
import Home from "./pages/Home";
import PatientList from "./pages/PatientList";
import PatientRecordPage from "./pages/PatientRecord";
import type { Me } from "./types";

function useHash() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const update = () => setHash(window.location.hash);
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  return hash.replace(/^#/, "") || "/";
}

function App() {
  const path = useHash();
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Me>("/api/me")
      .then(setMe)
      .catch((err) => {
        // 401 just means nobody is logged in yet
        if (!(err instanceof ApiError && err.status === 401)) setError(err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="page muted">Loading...</p>;
  if (error) return <p className="page error">{error}</p>;

  if (!me) {
    if (path === "/login/doctor") return <AuthPage key="doctor" role="doctor" />;
    if (path === "/login/patient") return <AuthPage key="patient" role="patient" />;
    return <Home />;
  }

  return (
    <>
      <header className="topbar">
        <div className="bar">
          <a className="brand-link" href="#/">
            <NorseLogo />
          </a>
          <div className="who">
            {me.picture && <img src={me.picture} alt="" />}
            <span className="role-pill">{me.role === "doctor" ? me.doctor?.department || "Doctor" : "Patient"}</span>
            <span>{me.doctor ? me.doctor.name : me.name}</span>
            <a className="button outline small" href="/auth/logout">Log out</a>
          </div>
        </div>
      </header>
      <main className="page">{route(path, me)}</main>
    </>
  );
}

function route(path: string, me: Me) {
  const match = path.match(/^\/patients\/([\w-]+)$/);
  if (match) return <PatientRecordPage key={match[1]} id={match[1]} me={me} />;
  if (path === "/" || path.startsWith("/login/")) {
    return me.role === "doctor" ? <PatientList me={me} /> : <PatientRecordPage id={me.patientId!} me={me} />;
  }
  return (
    <section>
      <p className="eyebrow">404</p>
      <h1>Page not found</h1>
      <p><a href="#/">Back to the start</a></p>
    </section>
  );
}

export default App;
