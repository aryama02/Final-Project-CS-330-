import { useEffect, useState } from "react";
import { api } from "../api";

const errors: Record<string, string> = {
  "not-a-doctor": "That Google account is not on the list of doctors.",
  "not-a-patient": "That Google account is not linked to a patient record.",
  "login-failed": "Login with Google did not finish. Please try again.",
};

function Home() {
  const error = new URLSearchParams(window.location.search).get("error");
  const [devLoginEnabled, setDevLoginEnabled] = useState<boolean | null>(null);
  const [configError, setConfigError] = useState("");

  useEffect(() => {
    api<{ devLoginEnabled: boolean }>("/auth/config")
      .then(({ devLoginEnabled: enabled }) => setDevLoginEnabled(enabled))
      .catch((err: Error) => setConfigError(err.message));
  }, []);

  return (
    <main className="page home">
      <h1>MediCore</h1>
      <p>One medical history for each patient, shared by every department in the hospital.</p>

      {error && <p className="error">{errors[error] ?? "Something went wrong, please try again."}</p>}

      {configError && <p className="error">{configError}</p>}
      {devLoginEnabled === null && !configError ? <p className="muted">Loading sign-in options...</p> : (
        <div className="choices">
          {(["doctor", "patient"] as const).map((role) => (
            devLoginEnabled ? (
              <form className="choice" action={`/auth/dev-login?role=${role}`} method="post" key={role}>
                <strong>I am a {role}</strong>
                <span>{role === "doctor"
                  ? "Search patients, read their history and record visits"
                  : "See your own visits, diagnoses and medication"}</span>
                <button type="submit">Continue with demo {role} account</button>
              </form>
            ) : (
              <a className="choice" href={`/auth/login?role=${role}`} key={role}>
                <strong>I am a {role}</strong>
                <span>{role === "doctor"
                  ? "Search patients, read their history and record visits"
                  : "See your own visits, diagnoses and medication"}</span>
              </a>
            )
          ))}
        </div>
      )}
      <p className="muted">
        {devLoginEnabled ? "Temporary demo sign-in is enabled. All patient data here is made up."
          : "Both log in with Google. All patient data here is made up."}
      </p>
    </main>
  );
}

export default Home;
