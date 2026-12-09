import { describe, expect, it } from "vitest";
import { check as checkPatient } from "./pages/PatientForm";
import { check as checkVisit } from "./pages/VisitForm";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("visit form", () => {
  it("needs symptoms", () => {
    expect(checkVisit(form({ symptoms: " " }))).toHaveProperty("symptoms");
  });

  it("needs dosage and frequency when there is a medication", () => {
    const errors = checkVisit(form({ symptoms: "Cough", medication: "Ibuprofen" }));
    expect(Object.keys(errors)).toEqual(["dosage", "frequency"]);
  });

  it("needs a reason for a referral", () => {
    const errors = checkVisit(form({ symptoms: "Cough", referral: "Radiology" }));
    expect(errors).toHaveProperty("referral_reason");
  });

  it("accepts a complete visit", () => {
    const errors = checkVisit(form({
      symptoms: "Cough for a week", medication: "Ibuprofen", dosage: "400 mg", frequency: "Every 8 hours",
    }));
    expect(errors).toEqual({});
  });
});

describe("patient form", () => {
  it("rejects a birth date in the future and a bad phone", () => {
    const errors = checkPatient(form({ first_name: "Ann", last_name: "Lee", date_of_birth: "2999-01-01", phone: "abc" }));
    expect(Object.keys(errors)).toEqual(["date_of_birth", "phone"]);
  });

  it("accepts a valid patient", () => {
    expect(checkPatient(form({ first_name: "Ann", last_name: "Lee", date_of_birth: "1990-05-01" }))).toEqual({});
  });
});
