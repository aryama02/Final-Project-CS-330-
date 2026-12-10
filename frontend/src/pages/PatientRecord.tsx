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
      {isDoctor && <p className="back"><a href="#/">All patients</a></p>}

      <div className="title-row">
        <div>
          <p className="eyebrow mono">{patient.patientNumber}</p>
          <h1>{patient.firstName} {patient.lastName}</h1>
        </div>
        {isDoctor && !adding && <button className="button" onClick={() => setAdding(true)}>Add visit</button>}
      </div>

      <dl className="details">
        <div><dt>Age</dt><dd>{patient.age}</dd></div>
        <div><dt>Date of birth</dt><dd>{formatDate(patient.dateOfBirth)}</dd></div>
        <div><dt>Sex</dt><dd>{patient.sex}</dd></div>
        <div><dt>Previous visits</dt><dd>{patient.visitCount}</dd></div>
        <div><dt>Phone</dt><dd>{patient.phone || "-"}</dd></div>
        <div><dt>Email</dt><dd>{patient.email || "-"}</dd></div>
        <div className="wide"><dt>Address</dt><dd>{patient.address || "-"}</dd></div>
      </dl>

      {adding && (
        <VisitForm
          patientId={patient.id}
          department={me.doctor!.department}
          onCancel={() => setAdding(false)}
          onSaved={() => { setAdding(false); load(); }}
        />
      )}

      <div className="section-head">
        <h2>Visit history</h2>
        <p className="note">Newest first</p>
      </div>
      {patient.encounters.length === 0 && <p className="note">No visits recorded yet.</p>}
      {patient.encounters.map((visit) => <Visit key={visit.id} visit={visit} />)}
    </section>
  );
}

function Visit({ visit }: { visit: Encounter }) {
  return (
    <article className="visit">
      <header>
        <span className="mono">{formatDate(visit.date)}</span>
        <span className="eyebrow">{visit.department}</span>
      </header>
      <p className="symptoms">{visit.symptoms}</p>
      <p className="note">{visit.doctor.name}, {visit.doctor.title}</p>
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
