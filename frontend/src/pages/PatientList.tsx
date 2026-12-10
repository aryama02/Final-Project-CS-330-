import { FormEvent, useEffect, useState } from "react";
import { api } from "../api";
import PatientForm from "./PatientForm";
import type { Me, PatientSummary } from "../types";

function PatientList({ me }: { me: Me }) {
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);

  function search(q = "") {
    setError("");
    api<PatientSummary[]>(`/api/patients?q=${encodeURIComponent(q)}`)
      .then(setPatients)
      .catch((err) => setError(err.message));
  }

  useEffect(() => search(), []);

  function onSearch(event: FormEvent) {
    event.preventDefault();
    search(query);
  }

  return (
    <section>
      <div className="title-row">
        <div>
          <p className="eyebrow">{me.doctor?.department}</p>
          <h1>Patients</h1>
          <p className="lede">
            Search by patient ID, name, or phone before registering someone new. Open a chart to see visits recorded by any department.
          </p>
        </div>
        {!adding && <button className="button" onClick={() => setAdding(true)}>New patient</button>}
      </div>

      {adding && <PatientForm onCancel={() => setAdding(false)} />}

      <form className="search" onSubmit={onSearch}>
        <input
          aria-label="Search patients"
          placeholder="Patient ID, name, or phone"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button className="button" type="submit">Search</button>
        {query && <button type="button" className="button outline" onClick={() => { setQuery(""); search(); }}>Clear</button>}
      </form>

      {error && <p className="error">{error}</p>}

      <table>
        <thead>
          <tr><th>Patient ID</th><th>Full name</th><th>Age</th><th>Home address</th><th>Phone</th><th>History</th></tr>
        </thead>
        <tbody>
          {patients.map((p) => (
            <tr key={p.id}>
              <td className="mono"><a href={`#/patients/${p.id}`}>{p.patientNumber}</a></td>
              <td><a href={`#/patients/${p.id}`}>{p.firstName} {p.lastName}</a></td>
              <td className="mono">{p.age}</td>
              <td className="patient-address">{p.address || "-"}</td>
              <td className="mono">{p.phone}</td>
              <td>{p.visitCount > 0 ? `Returning · ${p.visitCount} visit${p.visitCount === 1 ? "" : "s"}` : "No prior visits"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {patients.length === 0 && !error && <p className="note">No patients match that search.</p>}
    </section>
  );
}

export default PatientList;
