const errors: Record<string, string> = {
  "not-a-doctor": "That Google account is not on the list of doctors.",
  "not-a-patient": "That Google account is not linked to a patient record.",
  "login-failed": "Login with Google did not finish. Please try again.",
};

function Home() {
  const error = new URLSearchParams(window.location.search).get("error");

  return (
    <main className="page home">
      <h1>MediCore</h1>
      <p>One medical history for each patient, shared by every department in the hospital.</p>

      {error && <p className="error">{errors[error] ?? "Something went wrong, please try again."}</p>}

      <div className="choices">
        <a className="choice" href="/auth/login?role=doctor">
          <strong>I am a doctor</strong>
          <span>Search patients, read their history and record visits</span>
        </a>
        <a className="choice" href="/auth/login?role=patient">
          <strong>I am a patient</strong>
          <span>See your own visits, diagnoses and medication</span>
        </a>
      </div>
      <p className="muted">Both log in with Google. All patient data here is made up.</p>
    </main>
  );
}

export default Home;
