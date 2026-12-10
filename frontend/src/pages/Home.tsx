import { useEffect, useState } from "react";
import { api } from "../api";

type DevDoctor = { email: string; name: string; department: string };

const errors: Record<string, string> = {
  "not-a-doctor": "That Google account is not on the list of doctors.",
  "not-a-patient": "That Google account is not linked to a patient record.",
  "login-failed": "Login with Google did not finish. Please try again.",
};

function Home() {
  const error = new URLSearchParams(window.location.search).get("error");
  const [devLoginEnabled, setDevLoginEnabled] = useState<boolean | null>(null);
  const [configError, setConfigError] = useState("");
  const [doctors, setDoctors] = useState<DevDoctor[]>([]);
  const [doctorEmail, setDoctorEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  useEffect(() => {
    api<{ devLoginEnabled: boolean; doctors: DevDoctor[] }>("/auth/config")
      .then((config) => {
        setDevLoginEnabled(config.devLoginEnabled);
        setDoctors(config.doctors);
        setDoctorEmail(config.doctors[0]?.email ?? "");
      })
      .catch((err: Error) => setConfigError(err.message));
  }, []);

  async function loginAsDoctor(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      await api("/auth/dev-login", { role: "doctor", email: doctorEmail, password });
      window.location.assign("/");
    } catch (err) {
      setLoginError((err as Error).message);
      setLoggingIn(false);
    }
  }

  async function loginAsPatient() {
    setLoginError("");
    setLoggingIn(true);
    try {
      await api("/auth/dev-login", { role: "patient" });
      window.location.assign("/");
    } catch (err) {
      setLoginError((err as Error).message);
      setLoggingIn(false);
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="bar">
          <span className="wordmark">medicore</span>
        </div>
      </header>

      <main className="page home">
        <p className="eyebrow">Hospital records</p>
        <h1>One medical history for every patient.</h1>
        <p className="lede">
          Every department writes to the same record, so the next doctor sees what the last one found.
        </p>

        {error && <p className="error">{errors[error] ?? "Something went wrong, please try again."}</p>}
        {configError && <p className="error">{configError}</p>}

        {devLoginEnabled === null && !configError ? <p className="note">Loading sign-in options...</p> : (
          <div className="choices">
            {devLoginEnabled ? (
              <>
                <form className="choice" onSubmit={loginAsDoctor}>
                  <span className="eyebrow">Doctor</span>
                  <strong>Sign in as a doctor</strong>
                  <span>Search patients, read their history and record visits.</span>
                  <label>
                    Doctor email
                    <input
                      type="email"
                      list="demo-doctor-emails"
                      value={doctorEmail}
                      onChange={(event) => setDoctorEmail(event.target.value)}
                      required
                    />
                    <datalist id="demo-doctor-emails">
                      {doctors.map((doctor) => (
                        <option key={doctor.email} value={doctor.email}>
                          {doctor.name} · {doctor.department}
                        </option>
                      ))}
                    </datalist>
                  </label>
                  <label>
                    Local demo password
                    <input
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      autoComplete="current-password"
                      required
                    />
                  </label>
                  {loginError && <small className="error">{loginError}</small>}
                  <button className="button" type="submit" disabled={loggingIn || doctors.length === 0}>
                    {loggingIn ? "Signing in..." : "Sign in as doctor"}
                  </button>
                </form>
                <div className="choice">
                  <span className="eyebrow">Patient</span>
                  <strong>Continue as a patient</strong>
                  <span>See the sample patient's own visits, diagnoses and medication.</span>
                  {loginError && <small className="error">{loginError}</small>}
                  <button className="button outline" type="button" onClick={loginAsPatient} disabled={loggingIn}>
                    Continue as demo patient
                  </button>
                </div>
              </>
            ) : (
              (["doctor", "patient"] as const).map((role) => (
                <a className="choice" href={`/auth/login?role=${role}`} key={role}>
                  <span className="eyebrow">{role === "doctor" ? "Doctor" : "Patient"}</span>
                  <strong>Log in as a {role}</strong>
                  <span>{role === "doctor"
                    ? "Search patients, read their history and record visits."
                    : "See your own visits, diagnoses and medication."}</span>
                </a>
              ))
            )}
          </div>
        )}
        <p className="note">
          {devLoginEnabled ? "Local demo only. Use the local demo password, not your email account password."
            : "Both log in with Google. All patient data here is made up."}
        </p>
      </main>
    </>
  );
}

export default Home;
