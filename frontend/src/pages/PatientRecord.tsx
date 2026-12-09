import { useEffect, useState } from "react";
import { api, formatDate } from "../api";
import VisitForm from "./VisitForm";
import type { Encounter, Me, PatientRecord } from "../types";

function PatientRecordPage({ id, me }: { id: string; me: Me }) {
  const [patient, setPatient] = useState<PatientRecord | null>(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);

  function load() {
    api<PatientRecord>(`/api/patients/${id}`)
      .then(setPatient)
      .catch((err) => setError(err.message));
  }

  useEffect(load, [id]);

  if (error) return <p className="error">{error}</p>;
  if (!patient) return <p>Loading...</p>;

  const isDoctor = me.role === "doctor";

  return (
    <section>
      {isDoctor && <p><a href="#/">All patients</a></p>}

      <div className="title-row">
        <div>
          <h1>{patient.firstName} {patient.lastName}</h1>
          <p className="muted">{patient.patientNumber}</p>
        </div>
        {isDoctor && !adding && <button onClick={() => setAdding(true)}>Add visit</button>}
      </div>

      <dl className="details">
        <dt>Age</dt><dd>{patient.age}</dd>
        <dt>Date of birth</dt><dd>{formatDate(patient.dateOfBirth)}</dd>
        <dt>Sex</dt><dd>{patient.sex}</dd>
        <dt>Phone</dt><dd>{patient.phone || "-"}</dd>
        <dt>Email</dt><dd>{patient.email || "-"}</dd>
        <dt>Address</dt><dd>{patient.address || "-"}</dd>
        <dt>Previous visits</dt><dd>{patient.visitCount}</dd>
      </dl>

      {adding && (
        <VisitForm
          patientId={patient.id}
          department={me.doctor!.department}
          onCancel={() => setAdding(false)}
          onSaved={() => { setAdding(false); load(); }}
        />
      )}

      <h2>Visit history</h2>
      {patient.encounters.length === 0 && <p className="muted">No visits recorded yet.</p>}
      {patient.encounters.map((visit) => <Visit key={visit.id} visit={visit} />)}
    </section>
  );
}

function Visit({ visit }: { visit: Encounter }) {
  return (
    <article className="visit">
      <header>
        <strong>{formatDate(visit.date)}</strong>
        <span>{visit.department}</span>
        <span className="muted">{visit.doctor.name}, {visit.doctor.title}</span>
      </header>
      <p>{visit.symptoms}</p>
      <dl>
        {visit.diagnoses.map((d) => (
          <div key={d.description}><dt>Diagnosis</dt><dd>{d.description}{d.code && ` (${d.code})`}</dd></div>
        ))}
        {visit.prescriptions.map((p) => (
          <div key={p.medication}>
            <dt>Medication</dt>
            <dd>{p.medication} {p.dosage}, {p.frequency.toLowerCase()}{p.duration && ` for ${p.duration}`}</dd>
          </div>
        ))}
        {visit.referrals.map((r) => (
          <div key={r.department}><dt>Referred to</dt><dd>{r.department}: {r.reason}</dd></div>
        ))}
        {visit.notes && <div><dt>Notes</dt><dd>{visit.notes}</dd></div>}
      </dl>
    </article>
  );
}

export default PatientRecordPage;
