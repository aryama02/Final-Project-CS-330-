import { FormEvent, useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

type Patient = {
  id: string;
  patientNumber: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  sex: string;
  phone: string;
  status: string;
};

type TimelineItem = {
  id: string;
  kind: string;
  title: string;
  department: string;
  author: string;
  date: string;
  status: string;
  details?: string;
};

type PatientDetail = Patient & { email: string; timeline: TimelineItem[] };

const nav = ["Dashboard", "Patients", "Appointments", "Encounters", "Departments", "Admissions",
  "Laboratory", "Radiology", "Pharmacy", "Referrals", "Billing", "Staff", "Reports", "Audit Logs"];

function App() {
  const [section, setSection] = useState("Patients");
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selected, setSelected] = useState<PatientDetail | null>(null);
  const [query, setQuery] = useState("");
  const [showRegistration, setShowRegistration] = useState(false);
  const [showEncounter, setShowEncounter] = useState(false);
  const [error, setError] = useState("");

  async function loadPatients(search = "") {
    setError("");
    try {
      const response = await fetch(`${API}/api/patients?q=${encodeURIComponent(search)}`);
      if (!response.ok) throw new Error("Unable to load patients");
      setPatients(await response.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load patients");
    }
  }

  async function openPatient(id: string) {
    setError("");
    try {
      const response = await fetch(`${API}/api/patients/${id}`);
      if (!response.ok) throw new Error("Unable to load patient record");
      setSelected(await response.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load patient record");
    }
  }

  useEffect(() => {
    void loadPatients();
  }, []);

  async function registerPatient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch(`${API}/api/patients`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        first_name: form.get("firstName"),
        last_name: form.get("lastName"),
        date_of_birth: form.get("dateOfBirth"),
        sex: form.get("sex"),
        phone: form.get("phone"),
        email: form.get("email"),
      }),
    });
    if (!response.ok) {
      setError("Patient registration failed");
      return;
    }
    setShowRegistration(false);
    await loadPatients();
  }

  async function createEncounter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const form = new FormData(event.currentTarget);
    const department = String(form.get("department"));
    const author = String(form.get("author"));
    const reason = String(form.get("reason"));
    const response = await fetch(`${API}/api/patients/${selected.id}/encounters`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        department,
        encounter_type: department === "Emergency" ? "Emergency" : "Clinical",
        author,
        reason,
        diagnoses: form.get("diagnosis") ? [{
          code: String(form.get("code")),
          description: String(form.get("diagnosis")),
          author,
          department,
        }] : [],
        prescriptions: form.get("medication") ? [{
          medication: String(form.get("medication")),
          dosage: String(form.get("dosage")),
          frequency: String(form.get("frequency")),
          duration: String(form.get("duration")),
          prescriber: author,
        }] : [],
        referrals: form.get("referral") ? [{
          receiving_department: String(form.get("referral")),
          reason: String(form.get("reason")),
          referred_by: author,
        }] : [],
      }),
    });
    if (!response.ok) {
      setError("Encounter creation failed");
      return;
    }
    setShowEncounter(false);
    await openPatient(selected.id);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">M</span><div><strong>MediCore</strong><small>Clinical system</small></div></div>
        <nav>
          {nav.map((item) => <button className={section === item ? "active" : ""} key={item}
            onClick={() => { setSection(item); setSelected(null); if (item === "Patients") void loadPatients(); }}>
            {item}
          </button>)}
        </nav>
        <div className="user-card"><div className="avatar">DR</div><div><strong>Dr. Maya Chen</strong><small>Cardiology</small></div></div>
      </aside>

      <main>
        <header className="topbar">
          <div><small>Hospital / {section}</small><h1>{section}</h1></div>
          <button className="primary" onClick={() => setShowRegistration(true)}>+ Register patient</button>
        </header>

        {error && <div className="alert">{error}</div>}

        {section === "Patients" && !selected && (
          <section className="content">
            <div className="toolbar">
              <input aria-label="Search patients" value={query} onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => { if (event.key === "Enter") void loadPatients(query); }}
                placeholder="Search name or patient ID" />
              <button onClick={() => void loadPatients(query)}>Search</button>
            </div>
            <div className="table-card">
              <table>
                <thead><tr><th>Patient</th><th>Patient ID</th><th>Date of birth</th><th>Sex</th><th>Status</th></tr></thead>
                <tbody>
                  {patients.map((patient) => <tr key={patient.id} onClick={() => void openPatient(patient.id)}>
                    <td><strong>{patient.firstName} {patient.lastName}</strong><small>{patient.phone}</small></td>
                    <td>{patient.patientNumber}</td><td>{patient.dateOfBirth}</td><td>{patient.sex}</td>
                    <td><span className={`status ${patient.status}`}>{patient.status}</span></td>
                  </tr>)}
                  {patients.length === 0 && <tr><td colSpan={5} className="empty">No patient records found</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {selected && (
          <section className="content patient-detail">
            <button className="back" onClick={() => setSelected(null)}>← Patient directory</button>
            <div className="profile-card">
              <div className="profile-avatar">{selected.firstName[0]}{selected.lastName[0]}</div>
              <div><small>{selected.patientNumber}</small><h2>{selected.firstName} {selected.lastName}</h2>
                <p>{selected.sex} · DOB {selected.dateOfBirth} · {selected.phone}</p></div>
              <span className={`status ${selected.status}`}>{selected.status}</span>
              <button className="primary" onClick={() => setShowEncounter(true)}>+ New encounter</button>
            </div>

            <div className="timeline">
              <div className="section-heading"><h3>Longitudinal medical timeline</h3><small>{selected.timeline.length} records</small></div>
              {selected.timeline.map((item) => <article className="timeline-row" key={item.id}>
                <div className={`timeline-icon ${item.kind.toLowerCase()}`}>{item.kind[0]}</div>
                <div><div className="timeline-meta"><strong>{item.kind}</strong><span>{item.department}</span></div>
                  <h4>{item.title}</h4>{item.details && <p>{item.details}</p>}
                  <small>{item.author} · {new Date(item.date).toLocaleString()}</small></div>
                <span className={`status ${item.status}`}>{item.status}</span>
              </article>)}
              {selected.timeline.length === 0 && <div className="empty">No clinical history yet</div>}
            </div>
          </section>
        )}

        {section !== "Patients" && !selected && (
          <section className="content"><div className="module-placeholder">
            <h2>{section}</h2><p>This prototype module is connected to the MediCore navigation. Phase implementation will add its dedicated workflows.</p>
          </div></section>
        )}
      </main>

      {showRegistration && <Modal title="Register patient" onClose={() => setShowRegistration(false)}>
        <form onSubmit={registerPatient}>
          <div className="form-grid"><label>First name<input name="firstName" required /></label>
            <label>Last name<input name="lastName" required /></label>
            <label>Date of birth<input name="dateOfBirth" type="date" required /></label>
            <label>Sex<select name="sex" required><option>Female</option><option>Male</option><option>Other</option></select></label>
            <label>Phone<input name="phone" /></label><label>Email<input name="email" type="email" /></label></div>
          <button className="primary" type="submit">Create patient record</button>
        </form>
      </Modal>}

      {showEncounter && selected && <Modal title={`New encounter — ${selected.firstName} ${selected.lastName}`}
        onClose={() => setShowEncounter(false)}>
        <form onSubmit={createEncounter}>
          <div className="form-grid">
            <label>Department<select name="department"><option>Emergency</option><option>Cardiology</option>
              <option>Neurology</option><option>Pediatrics</option><option>Laboratory</option></select></label>
            <label>Author<input name="author" defaultValue="Dr. Maya Chen" required /></label>
            <label className="wide">Reason / visit summary<textarea name="reason" required /></label>
            <label>Diagnosis<select name="diagnosis"><option value="">None</option><option value="Chest pain">Chest pain</option>
              <option value="Migraine">Migraine</option><option value="Follow-up care">Follow-up care</option></select></label>
            <label>Diagnosis code<input name="code" defaultValue="R07.9" /></label>
            <label>Medication<input name="medication" placeholder="Optional" /></label>
            <label>Dosage<input name="dosage" placeholder="e.g. 81 mg" /></label>
            <label>Frequency<input name="frequency" placeholder="e.g. Once daily" /></label>
            <label>Duration<input name="duration" placeholder="e.g. 30 days" /></label>
            <label>Referral department<select name="referral"><option value="">None</option><option>Cardiology</option>
              <option>Neurology</option><option>Radiology</option><option>Laboratory</option></select></label>
          </div>
          <button className="primary" type="submit">Create encounter</button>
        </form>
      </Modal>}
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
    if (event.target === event.currentTarget) onClose();
  }}><div className="modal" role="dialog" aria-modal="true"><div className="modal-heading">
    <h3>{title}</h3><button aria-label="Close" onClick={onClose}>×</button></div>{children}</div></div>;
}

export default App;
