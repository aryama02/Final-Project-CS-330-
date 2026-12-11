import { FormEvent, useEffect, useState } from "react";
import { api } from "../api";
import { NorseLogo } from "../components/NorseLogo";

type Role = "doctor" | "patient";
type AuthMode = "login" | "register";

type AuthConfig = {
  departments: string[];
  sampleDoctorEmail: string;
  samplePatientEmail: string;
};

const DEFAULT_DEPARTMENTS = [
  "Emergency",
  "General Medicine",
  "Cardiology",
  "Neurology",
  "Orthopedics",
  "Dermatology",
  "Radiology",
];

function AuthPage({ role }: { role: Role }) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [departments, setDepartments] = useState<string[]>(DEFAULT_DEPARTMENTS);
  const [sampleDoctorEmail, setSampleDoctorEmail] = useState("swilliamson@norsecare.example");
  const [samplePatientEmail, setSamplePatientEmail] = useState("nicole.harmon@example.com");

  // Sign in state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Doctor registration state
  const [docName, setDocName] = useState("");
  const [docEmail, setDocEmail] = useState("");
  const [docDepartment, setDocDepartment] = useState("General Medicine");
  const [docTitle, setDocTitle] = useState("");
  const [docPassword, setDocPassword] = useState("");

  // Patient registration state
  const [patFirstName, setPatFirstName] = useState("");
  const [patLastName, setPatLastName] = useState("");
  const [patDob, setPatDob] = useState("");
  const [patSex, setPatSex] = useState("Female");
  const [patPhone, setPatPhone] = useState("");
  const [patAddress, setPatAddress] = useState("");
  const [patEmail, setPatEmail] = useState("");
  const [patPassword, setPatPassword] = useState("");

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    api<AuthConfig>("/auth/config")
      .then((cfg) => {
        if (cfg.departments?.length) {
          setDepartments(cfg.departments);
          setDocDepartment(cfg.departments[1] || cfg.departments[0]);
        }
        if (cfg.sampleDoctorEmail) setSampleDoctorEmail(cfg.sampleDoctorEmail);
        if (cfg.samplePatientEmail) setSamplePatientEmail(cfg.samplePatientEmail);
      })
      .catch(() => {});
  }, []);

  const isDoctor = role === "doctor";
  const otherRole: Role = isDoctor ? "patient" : "doctor";
  const sideImage = isDoctor ? "/images/clinical-team.jpg" : "/images/hero-doctor-patient.jpg";

  function fillSample() {
    setError("");
    setMode("login");
    setLoginEmail(isDoctor ? sampleDoctorEmail : samplePatientEmail);
    setLoginPassword("norsecare123");
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api("/auth/login", { role, email: loginEmail, password: loginPassword });
      window.location.assign("/");
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  }

  async function handleDoctorRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api("/auth/register", {
        role: "doctor",
        name: docName,
        email: docEmail,
        password: docPassword,
        department: docDepartment,
        title: docTitle,
      });
      window.location.assign("/");
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  }

  async function handlePatientRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api("/auth/register", {
        role: "patient",
        first_name: patFirstName,
        last_name: patLastName,
        email: patEmail,
        password: patPassword,
        date_of_birth: patDob,
        sex: patSex,
        phone: patPhone,
        address: patAddress,
      });
      window.location.assign("/");
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page-shell">
      <header className="nc-topbar">
        <div className="nc-bar">
          <a className="brand-link" href="#/">
            <NorseLogo light />
          </a>

          <div className="nc-nav-actions">
            <a className="nc-nav-link-white" href="#/">← Back to Home</a>
            <a className="nc-nav-btn patient" href={`#/login/${otherRole}`}>
              {isDoctor ? "Switch to Patient Login" : "Switch to Doctor Login"}
            </a>
          </div>
        </div>
      </header>

      <main className="auth-page-main">
        <div className="auth-split anim-up d1">
          {/* Left Photo & Context Card */}
          <aside className="auth-visual-panel">
            <div
              className="auth-visual-bg"
              style={{ backgroundImage: `url(${sideImage})` }}
              aria-hidden="true"
            />
            <div className="auth-visual-scrim" aria-hidden="true" />

            <div className="auth-visual-content">
              <span className="auth-role-badge">
                {isDoctor ? "NORSE CARE · DOCTOR PORTAL" : "NORSE CARE · PATIENT PORTAL"}
              </span>
              <h1>
                {isDoctor
                  ? "Welcome, Doctor."
                  : "Welcome to Your Health Record."}
              </h1>
              <p>
                {isDoctor
                  ? "Sign in with your Norse Care clinician credentials or open a new doctor account to access shared patient charts across all 7 departments."
                  : "Sign in to review your visits, diagnoses, and prescriptions—or open a new patient account in seconds."}
              </p>

              <ul className="auth-visual-list">
                {isDoctor ? (
                  <>
                    <li>Search patients by ID, name, or phone</li>
                    <li>Read full multi-department encounter history</li>
                    <li>Record visits, diagnoses, prescriptions &amp; referrals</li>
                  </>
                ) : (
                  <>
                    <li>Private access to your personal Norse Care chart</li>
                    <li>Track doctor notes, diagnoses &amp; active prescriptions</li>
                    <li>See referrals across hospital specialties</li>
                  </>
                )}
              </ul>
            </div>
          </aside>

          {/* Right Form Card */}
          <section className="auth-form-panel">
            <div className="auth-panel-head">
              <h2>
                {mode === "login"
                  ? isDoctor ? "Doctor Sign In" : "Patient Sign In"
                  : isDoctor ? "Open New Doctor Account" : "Open New Patient Account"}
              </h2>
              <p className="note">
                {mode === "login"
                  ? `Enter your ${role} email and password to continue.`
                  : `Create your Norse Care ${role} account — stored in ${isDoctor ? "doctor_accounts.csv" : "patient_accounts.csv"}.`}
              </p>
            </div>

            <div className="mode-tabs auth-tabs-full" role="tablist" aria-label="Account mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                className={mode === "login" ? "active" : ""}
                onClick={() => { setMode("login"); setError(""); }}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                className={mode === "register" ? "active" : ""}
                onClick={() => { setMode("register"); setError(""); }}
              >
                Open New Account
              </button>
            </div>

            {mode === "login" ? (
              <form className="auth-form" onSubmit={handleLogin}>
                <div className="auth-fields one-col">
                  <label>
                    {isDoctor ? "Doctor Email" : "Patient Email"}
                    <input
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder={isDoctor ? sampleDoctorEmail : samplePatientEmail}
                      autoComplete="email"
                      required
                    />
                  </label>
                  <label>
                    Password
                    <input
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      required
                    />
                  </label>
                </div>

                <div className="demo-strip">
                  <span>
                    Sample: <code className="mono">{isDoctor ? sampleDoctorEmail : samplePatientEmail}</code> · <code className="mono">norsecare123</code>
                  </span>
                  <button type="button" className="link-btn" onClick={fillSample}>
                    Use sample {role}
                  </button>
                </div>

                {error && <p className="error auth-error">{error}</p>}

                <div className="auth-actions">
                  <button className="button full-btn" type="submit" disabled={submitting}>
                    {submitting ? "Signing in..." : `Sign in as ${isDoctor ? "Doctor" : "Patient"}`}
                  </button>
                </div>
              </form>
            ) : isDoctor ? (
              <form className="auth-form" onSubmit={handleDoctorRegister}>
                <div className="auth-fields two-col">
                  <label className="wide">
                    Full Name
                    <input
                      type="text"
                      value={docName}
                      onChange={(e) => setDocName(e.target.value)}
                      placeholder="Dr. Astrid Lindqvist"
                      required
                    />
                  </label>
                  <label className="wide">
                    Norse Care Email
                    <input
                      type="email"
                      value={docEmail}
                      onChange={(e) => setDocEmail(e.target.value)}
                      placeholder="alindqvist@norsecare.example"
                      autoComplete="email"
                      required
                    />
                  </label>
                  <label>
                    Department
                    <select value={docDepartment} onChange={(e) => setDocDepartment(e.target.value)}>
                      {departments.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Title / Specialty
                    <input
                      type="text"
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                      placeholder="Cardiologist"
                      required
                    />
                  </label>
                  <label className="wide">
                    Password (minimum 6 characters)
                    <input
                      type="password"
                      value={docPassword}
                      onChange={(e) => setDocPassword(e.target.value)}
                      placeholder="Create a password"
                      minLength={6}
                      autoComplete="new-password"
                      required
                    />
                  </label>
                </div>

                {error && <p className="error auth-error">{error}</p>}

                <div className="auth-actions">
                  <button className="button full-btn" type="submit" disabled={submitting}>
                    {submitting ? "Creating doctor account..." : "Open Doctor Account"}
                  </button>
                </div>
              </form>
            ) : (
              <form className="auth-form" onSubmit={handlePatientRegister}>
                <div className="auth-fields two-col">
                  <label>
                    First Name
                    <input
                      type="text"
                      value={patFirstName}
                      onChange={(e) => setPatFirstName(e.target.value)}
                      placeholder="Freya"
                      required
                    />
                  </label>
                  <label>
                    Last Name
                    <input
                      type="text"
                      value={patLastName}
                      onChange={(e) => setPatLastName(e.target.value)}
                      placeholder="Solberg"
                      required
                    />
                  </label>
                  <label>
                    Date of Birth
                    <input
                      type="date"
                      value={patDob}
                      onChange={(e) => setPatDob(e.target.value)}
                      required
                    />
                  </label>
                  <label>
                    Sex
                    <select value={patSex} onChange={(e) => setPatSex(e.target.value)}>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other</option>
                    </select>
                  </label>
                  <label>
                    Email Address
                    <input
                      type="email"
                      value={patEmail}
                      onChange={(e) => setPatEmail(e.target.value)}
                      placeholder="freya.solberg@example.com"
                      autoComplete="email"
                      required
                    />
                  </label>
                  <label>
                    Password (min 6 chars)
                    <input
                      type="password"
                      value={patPassword}
                      onChange={(e) => setPatPassword(e.target.value)}
                      placeholder="Create a password"
                      minLength={6}
                      autoComplete="new-password"
                      required
                    />
                  </label>
                  <label>
                    Phone (optional)
                    <input
                      type="tel"
                      value={patPhone}
                      onChange={(e) => setPatPhone(e.target.value)}
                      placeholder="563-555-0142"
                    />
                  </label>
                  <label>
                    Address (optional)
                    <input
                      type="text"
                      value={patAddress}
                      onChange={(e) => setPatAddress(e.target.value)}
                      placeholder="120 Harbor Way, Duluth, MN"
                    />
                  </label>
                </div>

                {error && <p className="error auth-error">{error}</p>}

                <div className="auth-actions">
                  <button className="button full-btn" type="submit" disabled={submitting}>
                    {submitting ? "Creating patient account..." : "Open Patient Account"}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default AuthPage;
