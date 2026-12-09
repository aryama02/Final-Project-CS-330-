import { FormEvent, useEffect, useState } from "react";
import { api, formatDate } from "../api";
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
          <h1>Patients</h1>
          <p className="muted">{me.doctor?.title}, {me.doctor?.department}</p>
        </div>
        {!adding && <button onClick={() => setAdding(true)}>New patient</button>}
      </div>

      {adding && <PatientForm onCancel={() => setAdding(false)} />}

      <form className="search" onSubmit={onSearch}>
        <input
          aria-label="Search patients"
          placeholder="Patient ID like MC-000012, or a name"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button type="submit">Search</button>
        {query && <button type="button" className="plain" onClick={() => { setQuery(""); search(); }}>Clear</button>}
      </form>

      {error && <p className="error">{error}</p>}

      <table>
        <thead>
          <tr><th>Patient ID</th><th>Name</th><th>Date of birth</th><th>Sex</th><th>Phone</th></tr>
        </thead>
        <tbody>
          {patients.map((p) => (
            <tr key={p.id}>
              <td><a href={`#/patients/${p.id}`}>{p.patientNumber}</a></td>
              <td><a href={`#/patients/${p.id}`}>{p.lastName}, {p.firstName}</a></td>
              <td>{formatDate(p.dateOfBirth)}</td>
              <td>{p.sex}</td>
              <td>{p.phone}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {patients.length === 0 && !error && <p className="muted">No patients match that search.</p>}
    </section>
  );
}

export default PatientList;
