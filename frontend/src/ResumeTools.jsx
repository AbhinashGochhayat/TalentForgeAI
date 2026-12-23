
import { useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "https://talentforgeai-production.up.railway.app";

export default function ResumeTools() {
  const [file, setFile] = useState(null);
  const [jobId, setJobId] = useState("1");
  const [uploading, setUploading] = useState(false);
  const [matching, setMatching] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [match, setMatch] = useState(null);
  const [uploaded, setUploaded] = useState(false);

  const token = localStorage.getItem("talentforge_token");

  async function uploadResume(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setMatch(null);

    if (!token) {
      setError("Please log in to your job-seeker account first.");
      return;
    }

    if (!file) {
      setError("Please select your resume first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setUploading(true);

    try {
      const response = await fetch(
        `${API_URL}/applications/resume/upload`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Resume upload failed.");
      }

      setUploaded(true);
      setMessage(data.message || "Resume uploaded successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function matchResume(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setMatch(null);

    if (!token) {
      setError("Please log in first.");
      return;
    }

    if (!uploaded) {
      setError("Upload your resume before matching it with a job.");
      return;
    }

    if (!jobId || Number(jobId) <= 0) {
      setError("Enter a valid job ID.");
      return;
    }

    setMatching(true);

    try {
      const response = await fetch(
        `${API_URL}/applications/resume/match/${jobId}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Job matching failed.");
      }

      setMatch(data);
      setMessage("Resume matching completed.");
    } catch (err) {
      setError(err.message);
    } finally {
      setMatching(false);
    }
  }

  const percentage = Number(
    match?.match_percentage ?? match?.match_score ?? 0
  );

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <p style={styles.eyebrow}>CAREER INTELLIGENCE</p>
          <h2 style={styles.heading}>Resume & Job Matching</h2>
          <p style={styles.subheading}>
            Upload your resume and check how well your skills match a job.
          </p>
        </div>
        <div style={styles.headerIcon}>✦</div>
      </div>

      {message && <div style={styles.success}>{message}</div>}
      {error && <div style={styles.error}>{error}</div>}

      <div style={styles.grid}>
        <section style={styles.card}>
          <div style={styles.icon}>📄</div>
          <h3 style={styles.cardTitle}>Upload your resume</h3>
          <p style={styles.description}>
            Select your latest resume in PDF or DOCX format.
          </p>

          <form onSubmit={uploadResume}>
            <label style={styles.fileBox}>
              <span style={{ fontSize: 28 }}>⬆</span>
              <strong>{file ? file.name : "Choose your resume"}</strong>
              <small>PDF or DOCX</small>
              <input
                type="file"
                accept=".pdf,.docx"
                onChange={(event) => {
                  setFile(event.target.files?.[0] || null);
                  setUploaded(false);
                  setMatch(null);
                }}
                style={{ display: "none" }}
              />
            </label>

            <button
              type="submit"
              disabled={uploading}
              style={styles.primaryButton}
            >
              {uploading ? "Uploading..." : "Upload Resume"}
            </button>
          </form>

          {uploaded && (
            <p style={styles.uploaded}>✓ Resume uploaded successfully</p>
          )}
        </section>

        <section style={styles.card}>
          <div style={styles.icon}>🎯</div>
          <h3 style={styles.cardTitle}>Check job match</h3>
          <p style={styles.description}>
            Enter a job ID to compare your resume skills with its requirements.
          </p>

          <form onSubmit={matchResume}>
            <label style={styles.label}>Job ID</label>
            <input
              type="number"
              min="1"
              value={jobId}
              onChange={(event) => setJobId(event.target.value)}
              style={styles.input}
              placeholder="Enter job ID"
            />

            <button
              type="submit"
              disabled={matching}
              style={styles.primaryButton}
            >
              {matching ? "Checking..." : "Find My Match"}
            </button>
          </form>
        </section>
      </div>

      {match && (
        <section style={styles.resultCard}>
          <h3 style={styles.cardTitle}>Your matching results</h3>

          <div style={styles.scoreArea}>
            <div style={styles.scoreCircle}>
              <strong>{percentage}%</strong>
              <small>Match</small>
            </div>
            <div>
              <h3 style={{ margin: "0 0 8px" }}>
                {percentage >= 75
                  ? "Strong skill match"
                  : percentage >= 45
                  ? "Partial skill match"
                  : "More skills to develop"}
              </h3>
              <p style={styles.description}>
                This result is based on matching resume keywords with the job's
                required skills.
              </p>
            </div>
          </div>

          <div style={styles.skillsGrid}>
            <div>
              <h4 style={styles.skillHeading}>Matched skills</h4>
              {Array.isArray(match.matched_skills) &&
              match.matched_skills.length > 0 ? (
                <div style={styles.tags}>
                  {match.matched_skills.map((skill) => (
                    <span key={skill} style={styles.matchedTag}>
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p style={styles.description}>No matched skills returned.</p>
              )}
            </div>

            <div>
              <h4 style={styles.skillHeading}>Skills to improve</h4>
              {Array.isArray(match.missing_skills) &&
              match.missing_skills.length > 0 ? (
                <div style={styles.tags}>
                  {match.missing_skills.map((skill) => (
                    <span key={skill} style={styles.missingTag}>
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p style={styles.description}>No missing skills returned.</p>
              )}
            </div>
          </div>

          <p style={styles.note}>
            Note: This is keyword-based matching, not a trained AI prediction.
          </p>
        </section>
      )}
    </div>
  );
}

const styles = {
  page: {
    width: "100%",
    maxWidth: 1100,
    margin: "0 auto",
    padding: "28px 20px",
    color: "#172033",
    fontFamily: "Arial, sans-serif",
    boxSizing: "border-box",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    marginBottom: 24,
  },
  eyebrow: {
    color: "#635bdb",
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: 2,
  },
  heading: { fontSize: 28, margin: "6px 0" },
  subheading: { color: "#687386", margin: 0, lineHeight: 1.6 },
  headerIcon: {
    background: "#eeedff",
    color: "#635bdb",
    borderRadius: 16,
    padding: 18,
    fontSize: 28,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
    gap: 20,
  },
  card: {
    background: "#ffffff",
    border: "1px solid #e5e8ef",
    borderRadius: 16,
    padding: 24,
    boxShadow: "0 5px 20px rgba(20,30,60,0.04)",
  },
  icon: { fontSize: 27, marginBottom: 12 },
  cardTitle: { fontSize: 19, margin: "0 0 8px" },
  description: { color: "#687386", fontSize: 14, lineHeight: 1.6 },
  fileBox: {
    border: "2px dashed #c9c8ef",
    borderRadius: 12,
    padding: 24,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 9,
    cursor: "pointer",
    margin: "20px 0",
    background: "#fafaff",
    textAlign: "center",
  },
  primaryButton: {
    width: "100%",
    background: "#635bdb",
    color: "#fff",
    border: 0,
    borderRadius: 10,
    padding: "13px 16px",
    fontWeight: 700,
    cursor: "pointer",
    marginTop: 14,
  },
  uploaded: { color: "#16834a", fontSize: 13, fontWeight: 700 },
  label: { display: "block", fontSize: 13, fontWeight: 700, marginTop: 20 },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: 13,
    border: "1px solid #dce1eb",
    borderRadius: 9,
    marginTop: 8,
    fontSize: 15,
  },
  success: {
    background: "#eaf8ef",
    color: "#176b3b",
    padding: 12,
    borderRadius: 9,
    marginBottom: 16,
  },
  error: {
    background: "#fff0f0",
    color: "#b42318",
    padding: 12,
    borderRadius: 9,
    marginBottom: 16,
  },
  resultCard: {
    background: "#fff",
    border: "1px solid #e5e8ef",
    borderRadius: 16,
    padding: 24,
    marginTop: 22,
  },
  scoreArea: {
    display: "flex",
    alignItems: "center",
    gap: 22,
    flexWrap: "wrap",
    margin: "20px 0",
  },
  scoreCircle: {
    width: 112,
    height: 112,
    borderRadius: "50%",
    background: "#eeedff",
    color: "#5148c8",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  skillsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 20,
  },
  skillHeading: { fontSize: 14 },
  tags: { display: "flex", flexWrap: "wrap", gap: 8 },
  matchedTag: {
    background: "#e8f7ed",
    color: "#167342",
    padding: "7px 10px",
    borderRadius: 20,
    fontSize: 12,
  },
  missingTag: {
    background: "#fff2e7",
    color: "#a64b0b",
    padding: "7px 10px",
    borderRadius: 20,
    fontSize: 12,
  },
  note: { color: "#7a8494", fontSize: 12, marginTop: 22 },
};
