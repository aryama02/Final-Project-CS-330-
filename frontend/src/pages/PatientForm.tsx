import { FormEvent, useState } from "react";
import { api } from "../api";
import { Field, type Errors } from "./Field";
import type { PatientSummary } from "../types";

function text(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim();
}

export function check(form: FormData): Errors {
  const errors: Errors = {};
  if (!text(form, "first_name")) errors.first_name = "Enter a first name";
  if (!text(form, "last_name")) errors.last_name = "Enter a last name";

  const born = text(form, "date_of_birth");
  if (!born) errors.date_of_birth = "Enter the date of birth";
  else if (new Date(born) > new Date()) errors.date_of_birth = "Date of birth cannot be in the future";

  const phone = text(form, "phone");
  if (phone && !/^[0-9+()\-. ]{7,20}$/.test(phone)) errors.phone = "Use digits only, like 563-555-0142";
  const email = text(form, "email");
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.email = "That email does not look right";
  return errors;
}

function PatientForm({ onCancel }: { onCancel: () => void }) {
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const found = check(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    setServerError("");
    try {
      const patient = await api<PatientSummary>("/api/patients", Object.fromEntries(form));
      window.location.hash = `#/patients/${patient.id}`;
    } catch (err) {
      setServerError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h2>New patient</h2>
      <p className="note form-note">Search the directory by patient ID, name, or phone first to avoid creating a second chart for a returning patient.</p>
      <div className="fields">
        <Field label="First name" name="first_name" errors={errors} />
        <Field label="Last name" name="last_name" errors={errors} />
        <Field label="Date of birth" name="date_of_birth" type="date" errors={errors} />
        <label>
          Sex
          <select name="sex">
            <option>Female</option>
            <option>Male</option>
            <option>Other</option>
          </select>
        </label>
        <Field label="Phone (optional)" name="phone" errors={errors} />
        <Field label="Email (optional)" name="email" type="email" errors={errors} />
        <Field label="Address (optional)" name="address" errors={errors} wide />
      </div>
      {serverError && <p className="error">{serverError}</p>}
      <div className="actions">
        <button className="button" type="submit" disabled={saving}>{saving ? "Saving..." : "Save patient"}</button>
        <button type="button" className="button outline" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default PatientForm;
