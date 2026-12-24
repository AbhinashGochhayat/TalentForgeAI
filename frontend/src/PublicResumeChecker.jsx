import { useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Link2,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Target,
  UploadCloud,
  X,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import "./PublicResumeChecker.css";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "https://talentforgeai-production.up.railway.app";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_DESCRIPTION_LENGTH = 30000;

export default function PublicResumeChecker() {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [jobTitle, setJobTitle] = useState("");
  const [description, setDescription] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [sourceMode, setSourceMode] = useState("description");
  const [consent, setConsent] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  function chooseFile(candidate) {
    setError("");
    setResult(null);
    if (!candidate) return;

    const extension = candidate.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "docx"].includes(extension)) {
      setFile(null);
      setError("Please select a PDF or DOCX resume.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (candidate.size > MAX_FILE_SIZE) {
      setFile(null);
      setError("The resume must be 5 MB or smaller.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setFile(candidate);
  }

  function clearFile() {
    setFile(null);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setResult(null);

    if (!file) {
      setError("Upload your resume before starting the comparison.");
      return;
    }
    if (sourceMode === "description" && !description.trim()) {
      setError("Paste the job description so we can compare the role.");
      return;
    }
    if (sourceMode === "url" && !jobUrl.trim()) {
      setError("Enter a public job-posting URL.");
      return;
    }
    if (!consent) {
      setError("Please read and accept the resume-processing notice before continuing.");
      return;
    }

    const form = new FormData();
    form.append("file", file);
    form.append("job_title", jobTitle.trim());
    form.append("job_description", sourceMode === "description" ? description.trim() : "");
    form.append("job_url", sourceMode === "url" ? jobUrl.trim() : "");

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/public/resume-match`, {
        method: "POST",
        body: form,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const detail = typeof data.detail === "string" ? data.detail : "Resume comparison failed.";
        throw new Error(detail);
      }
      setResult(data);
    } catch (err) {
      setError(err.message || "Could not connect to the resume comparison service.");
    } finally {
      setLoading(false);
    }
  }

  const score = Math.max(0, Math.min(100, Number(result?.match_score ?? 0)));
  const semanticScore = result?.semantic_similarity_score;
  const keywordScore = result?.keyword_match_score;

  return (
    <section className="tf-resume" aria-labelledby="tf-resume-title">
      <div className="tf-resume-heading">
        <span className="tf-resume-kicker"><Sparkles size={15} /> TALENTFORGE AI · FREE CAREER TOOL</span>
        <h2 id="tf-resume-title">Make your resume fit the role.</h2>
        <p>Compare your resume with a job description and understand how closely your experience aligns with the opportunity.</p>
        <div className="tf-resume-trust">
          <span><CheckCircle2 size={15} /> No account required</span>
          <span><FileText size={15} /> PDF and DOCX</span>
          <span><Target size={15} /> Skills + semantic match</span>
        </div>
      </div>

      <div className="tf-resume-layout">
        <form className="tf-resume-form" onSubmit={handleSubmit}>
          <div className="tf-resume-step-heading">
            <span className="tf-resume-step">01</span>
            <div><h3>Your resume</h3><p>Upload a current copy to start the comparison.</p></div>
          </div>

          <input
            ref={fileInputRef}
            id="tf-resume-file"
            className="tf-resume-file-input"
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(event) => chooseFile(event.target.files?.[0])}
          />
          <label
            htmlFor="tf-resume-file"
            className={`tf-resume-drop ${dragging ? "is-dragging" : ""} ${file ? "has-file" : ""}`}
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => { event.preventDefault(); setDragging(false); chooseFile(event.dataTransfer.files?.[0]); }}
          >
            <span className="tf-resume-upload-icon"><UploadCloud size={25} /></span>
            <strong>{file ? file.name : "Drop your resume here"}</strong>
            <span>{file ? `${(file.size / 1024).toFixed(0)} KB · Ready to compare` : "or click to browse · PDF or DOCX · up to 5 MB"}</span>
          </label>
          {file && (
            <button type="button" className="tf-resume-remove" onClick={clearFile}>
              <X size={14} /> Remove file
            </button>
          )}

          <div className="tf-resume-field tf-resume-role-field">
            <label htmlFor="tf-job-title">Target role <span>Optional</span></label>
            <input id="tf-job-title" value={jobTitle} maxLength={180} onChange={(event) => setJobTitle(event.target.value)} placeholder="e.g. Junior Python Developer" />
          </div>

          <div className="tf-resume-step-heading tf-resume-step-two">
            <span className="tf-resume-step">02</span>
            <div><h3>The job you want</h3><p>Paste the job details or add a supported public job link.</p></div>
          </div>

          <div className="tf-resume-tabs" role="tablist" aria-label="Job information source">
            <button type="button" role="tab" aria-selected={sourceMode === "description"} className={sourceMode === "description" ? "active" : ""} onClick={() => { setSourceMode("description"); setError(""); setResult(null); }}>
              <FileText size={16} /> Paste description
            </button>
            <button type="button" role="tab" aria-selected={sourceMode === "url"} className={sourceMode === "url" ? "active" : ""} onClick={() => { setSourceMode("url"); setError(""); setResult(null); }}>
              <Link2 size={16} /> Job link
            </button>
          </div>

          {sourceMode === "description" ? (
            <div className="tf-resume-field">
              <label htmlFor="tf-job-description">Job description</label>
              <textarea id="tf-job-description" rows={7} maxLength={MAX_DESCRIPTION_LENGTH} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Paste the responsibilities, qualifications and required skills from the job posting..." />
              <div className="tf-resume-char-count">{description.length.toLocaleString()} / {MAX_DESCRIPTION_LENGTH.toLocaleString()}</div>
            </div>
          ) : (
            <div className="tf-resume-field">
              <label htmlFor="tf-job-url">Public job-posting URL</label>
              <input id="tf-job-url" type="url" value={jobUrl} onChange={(event) => setJobUrl(event.target.value)} placeholder="https://careers.company.com/jobs/..." />
              <p className="tf-resume-help">Only supported public HTTPS job sites can be read. Login-only or script-heavy pages may not work; paste the description instead.</p>
            </div>
          )}

          <label className="tf-resume-consent">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            <span><strong>I agree to the resume-processing notice.</strong><small>To calculate semantic similarity, resume text and job text are sent to Google Gemini to create embeddings. TalentForge does not save the uploaded resume to its database or permanent file storage through this endpoint. Avoid uploading information you do not wish to share with this processor.</small></span>
          </label>

          {error && <div className="tf-resume-error" role="alert"><AlertCircle size={17} /> {error}</div>}

          <button className="tf-resume-submit" type="submit" disabled={loading}>
            {loading ? <><LoaderCircle className="tf-resume-spin" size={18} /> Comparing your resume...</> : <>Analyze my resume <ArrowRight size={18} /></>}
          </button>
          <p className="tf-resume-footnote"><LockKeyhole size={13} /> No registration required. Results are an estimate, not a hiring decision.</p>
        </form>

        <aside className="tf-resume-side">
          <div className="tf-resume-side-card">
            <div className="tf-resume-side-icon"><Sparkles size={20} /></div>
            <span className="tf-resume-side-label">WHAT YOU'LL GET</span>
            <h3>A clearer picture of your fit.</h3>
            <div className="tf-resume-benefit"><span>01</span><div><strong>Overall match</strong><small>A combined semantic and skill comparison.</small></div></div>
            <div className="tf-resume-benefit"><span>02</span><div><strong>Matched skills</strong><small>Skills found in both the resume and job.</small></div></div>
            <div className="tf-resume-benefit"><span>03</span><div><strong>Skill gaps</strong><small>Requirements not detected in your resume.</small></div></div>
            <div className="tf-resume-benefit"><span>04</span><div><strong>Practical suggestions</strong><small>Ideas to improve how you present relevant experience.</small></div></div>
            <div className="tf-resume-side-note"><ShieldCheck size={16} /><span>Be accurate: only add skills and experience you genuinely have.</span></div>
          </div>
        </aside>
      </div>

      {result && (
        <div className="tf-resume-results" aria-live="polite">
          <div className="tf-resume-result-header">
            <div><span className="tf-resume-kicker">YOUR COMPARISON REPORT</span><h3>{result.job_title || jobTitle || "Target role"}</h3>{result.job_url && <a href={result.job_url} target="_blank" rel="noreferrer">View source job posting <ArrowRight size={13} /></a>}</div>
            <div className="tf-resume-score" style={{ "--score": `${score * 3.6}deg` }}><div><strong>{score.toFixed(0)}%</strong><span>Overall match</span></div></div>
          </div>
          <div className="tf-resume-score-breakdown">
            <div><span>Semantic similarity</span><strong>{semanticScore == null ? "—" : `${semanticScore}%`}</strong></div>
            <div><span>Keyword skill match</span><strong>{keywordScore == null ? "—" : `${keywordScore}%`}</strong></div>
            <div><span>Skills matched</span><strong>{result.matched_skill_count ?? 0} / {result.required_skill_count ?? 0}</strong></div>
          </div>
          <div className="tf-resume-assessment"><CheckCircle2 size={19} /><div><strong>{result.assessment || "Comparison complete"}</strong><p>This score is an estimate from semantic similarity and detected skill overlap.</p></div></div>
          <div className="tf-resume-skill-grid">
            <div className="tf-resume-skill-panel"><h4>Matched skills</h4><div className="tf-resume-tags">{result.matched_skills?.length ? result.matched_skills.map((skill) => <span className="matched" key={skill}>{skill}</span>) : <small>No matching skills detected.</small>}</div></div>
            <div className="tf-resume-skill-panel"><h4>Skills to review</h4><div className="tf-resume-tags">{result.missing_skills?.length ? result.missing_skills.map((skill) => <span className="missing" key={skill}>{skill}</span>) : <small>No missing skills detected.</small>}</div></div>
          </div>
          <div className="tf-resume-suggestions"><h4>Suggestions to strengthen your resume</h4><ul>{result.suggestions?.map((suggestion, index) => <li key={`${index}-${suggestion}`}>{suggestion}</li>)}</ul></div>
          <p className="tf-resume-disclaimer">{result.disclaimer || "This is an indicative semantic and keyword comparison, not an employer ATS score, hiring probability or guarantee of an interview."}</p>
          <button type="button" className="tf-resume-reset" onClick={() => { setResult(null); setError(""); }}><RotateCcw size={15} /> Start another comparison</button>
        </div>
      )}
    </section>
  );
}
