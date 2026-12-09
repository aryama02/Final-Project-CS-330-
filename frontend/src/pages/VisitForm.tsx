import { FormEvent, useEffect, useState } from "react";
import { api } from "../api";
import { Field, TextArea, type Errors } from "./Field";

function text(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim();
}

export function check(form: FormData): Errors {
  const errors: Errors = {};
  if (text(form, "symptoms").length < 3) errors.symptoms = "Describe the symptoms";

  // medication needs a dose and how often
  if (text(form, "medication")) {
    if (!text(form, "dosage")) errors.dosage = "Enter the dosage";
    if (!text(form, "frequency")) errors.frequency = "Enter how often";
  } else if (text(form, "dosage") || text(form, "frequency")) {
    errors.medication = "Enter the medication name";
  }

  if (text(form, "referral") && !text(form, "referral_reason")) {
    errors.referral_reason = "Say why the patient is referred";
  }
  return errors;
}

function VisitForm({ patientId, department, onCancel, onSaved }:
  { patientId: string; department: string; onCancel: () => void; onSaved: () => void }) {
  const [departments, setDepartments] = useState<string[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<string[]>("/api/departments").then((all) => setDepartments(all.filter((d) => d !== department)));
  }, [department]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const found = check(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    const body = {
      symptoms: text(form, "symptoms"),
      notes: text(form, "notes"),
      diagnoses: text(form, "diagnosis")
        ? [{ code: text(form, "code"), description: text(form, "diagnosis") }] : [],
      prescriptions: text(form, "medication")
        ? [{ medication: text(form, "medication"), dosage: text(form, "dosage"),
             frequency: text(form, "frequency"), duration: text(form, "duration") }] : [],
      referrals: text(form, "referral")
        ? [{ department: text(form, "referral"), reason: text(form, "referral_reason") }] : [],
    };

    setSaving(true);
    setServerError("");
    try {
      await api(`/api/patients/${patientId}/encounters`, body);
      onSaved();
    } catch (err) {
      setServerError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h2>New visit, {department}</h2>
      <div className="fields">
        <TextArea label="Symptoms" name="symptoms" errors={errors} />
        <Field label="Diagnosis" name="diagnosis" errors={errors} />
        <Field label="ICD-10 code (optional)" name="code" errors={errors} />
        <Field label="Medication" name="medication" errors={errors} />
        <Field label="Dosage" name="dosage" placeholder="500 mg" errors={errors} />
        <Field label="How often" name="frequency" placeholder="Twice daily" errors={errors} />
        <Field label="For how long" name="duration" placeholder="14 days" errors={errors} />
        <label>
          Refer to
          <select name="referral" defaultValue="">
            <option value="">No referral</option>
            {departments.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <Field label="Reason for referral" name="referral_reason" errors={errors} />
        <TextArea label="Notes (optional)" name="notes" errors={errors} />
      </div>
      {serverError && <p className="error">{serverError}</p>}
      <div className="actions">
        <button className="button" type="submit" disabled={saving}>{saving ? "Saving..." : "Save visit"}</button>
        <button type="button" className="button outline" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default VisitForm;
