export type Me = {
  name: string;
  email: string;
  picture: string;
  role: "doctor" | "patient";
  doctor?: { name: string; title: string; department: string };
  patientId?: string;
};

export type PatientSummary = {
  id: string;
  patientNumber: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  age: number;
  sex: string;
  phone: string;
  address: string;
  visitCount: number;
  status: string;
};

export type Encounter = {
  id: string;
  date: string;
  department: string;
  doctor: { name: string; title: string };
  symptoms: string;
  notes: string;
  diagnoses: { code: string; description: string }[];
  prescriptions: { medication: string; dosage: string; frequency: string; duration: string; status: string }[];
  referrals: { department: string; reason: string; status: string }[];
};

export type PatientRecord = PatientSummary & {
  email: string;
  address: string;
  encounters: Encounter[];
};
