

import { useEffect, useState } from "react";
import ResumeTools from "./ResumeTools";
import PublicResumeChecker from "./PublicResumeChecker";

import {

  ArrowRight,

  BrainCircuit,

  BriefcaseBusiness,

  Search,

  Sparkles,

  TrendingUp,

  Users,

  X,

  LogIn,

  UserPlus,

  LogOut,

  LayoutDashboard,

  Clock,

  CheckCircle,

  RefreshCw,

  Plus,

  Eye,

  UserCheck,

  XCircle,

} from "lucide-react";

import "./App.css";



const API_URL = import.meta.env.VITE_API_URL || "https://talentforgeai-production.up.railway.app";



function App() {

  const [jobs, setJobs] = useState([]);

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");



  const [token, setToken] = useState(

    () => localStorage.getItem("talentforge_token") || ""

  );

  const [user, setUser] = useState(null);



  const [authMode, setAuthMode] = useState("");

  const [authRole, setAuthRole] = useState("job_seeker");

  const [fullName, setFullName] = useState("");

  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [authError, setAuthError] = useState("");

  const [authMessage, setAuthMessage] = useState("");

  const [authLoading, setAuthLoading] = useState(false);



  const [activeTab, setActiveTab] = useState("home");



  // Job seeker state

  const [applications, setApplications] = useState([]);

  const [applicationsLoading, setApplicationsLoading] = useState(false);

  const [applicationsError, setApplicationsError] = useState("");

  const [selectedJob, setSelectedJob] = useState(null);

  const [coverLetter, setCoverLetter] = useState("");

  const [applicationError, setApplicationError] = useState("");

  const [applicationMessage, setApplicationMessage] = useState("");

  const [applicationLoading, setApplicationLoading] = useState(false);



  // Recruiter state

  const [recruiterJobs, setRecruiterJobs] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");

  const [recruiterLoading, setRecruiterLoading] = useState(false);

  const [recruiterError, setRecruiterError] = useState("");

  const [jobTitle, setJobTitle] = useState("");

  const [jobCompany, setJobCompany] = useState("");

  const [jobDescription, setJobDescription] = useState("");

  const [jobSkills, setJobSkills] = useState("");

  const [jobLocation, setJobLocation] = useState("");

  const [postingJob, setPostingJob] = useState(false);

  const [jobMessage, setJobMessage] = useState("");



  const [selectedRecruiterJob, setSelectedRecruiterJob] = useState(null);

  const [recruiterApplicants, setRecruiterApplicants] = useState([]);

  const [applicantsLoading, setApplicantsLoading] = useState(false);

  const [applicantsError, setApplicantsError] = useState("");



  const inputStyle = {

    width: "100%",

    padding: "12px 14px",

    border: "1px solid #d8deea",

    borderRadius: 9,

    fontSize: 15,

    boxSizing: "border-box",

    marginTop: 6,

    marginBottom: 16,

    background: "#fff",

    color: "#17243b",

  };



  const labelStyle = {

    display: "block",

    fontSize: 14,

    fontWeight: 600,

    color: "#334155",

  };



  const panelStyle = {

    maxWidth: 1180,

    margin: "42px auto 76px",

    padding: "clamp(22px, 4vw, 42px)",

    minHeight: "65vh",

    background: "#ffffff",

    border: "1px solid #e9edf5",

    borderRadius: 24,

    boxShadow: "0 24px 70px rgba(28, 42, 83, 0.08)",

  };



  const cardStyle = {

    padding: 24,

    border: "1px solid #e7ebf4",

    borderRadius: 18,

    background: "#fff",

    boxShadow: "0 12px 32px rgba(26, 39, 75, 0.055)",

  };



  // Load public jobs

  async function loadJobs() {

    try {

      setLoading(true);

      const response = await fetch(`${API_URL}/jobs`);



      if (!response.ok) {

        throw new Error("Could not load jobs.");

      }



      const data = await response.json();

      setJobs(data);

      setError("");

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);

    }

  }



  // Restore login session
  useEffect(() => {

    async function restoreUser() {

      if (!token) {

        setUser(null);

        return;

      }



      try {

        const response = await fetch(`${API_URL}/auth/me`, {

          headers: {

            Authorization: `Bearer ${token}`,

          },

        });



        if (!response.ok) {

          throw new Error("Session expired");

        }



        const data = await response.json();

        setUser(data);

      } catch {

        localStorage.removeItem("talentforge_token");

        setToken("");

        setUser(null);

      }

    }



    restoreUser();

  }, [token]);



  useEffect(() => {

    loadJobs();

  }, []);



  // Load job seeker applications
  async function loadApplications() {

    if (!token) return;



    setApplicationsLoading(true);

    setApplicationsError("");



    try {

      const response = await fetch(`${API_URL}/applications/`, {

        headers: {

          Authorization: `Bearer ${token}`,

        },

      });



      const data = await response.json();



      if (!response.ok) {

        throw new Error(data.detail || "Could not load applications.");

      }



      setApplications(data);

    } catch (err) {

      setApplicationsError(err.message);

    } finally {

      setApplicationsLoading(false);

    }

  }



  // Load recruiter jobs
  async function loadRecruiterJobs() {

    if (!token) return;



    setRecruiterLoading(true);

    setRecruiterError("");



    try {

      const response = await fetch(

        `${API_URL}/applications/recruiter/jobs`,

        {

          headers: {

            Authorization: `Bearer ${token}`,

          },

        }

      );



      const data = await response.json();



      if (!response.ok) {

        throw new Error(data.detail || "Could not load recruiter jobs.");

      }



      setRecruiterJobs(data);

    } catch (err) {

      setRecruiterError(err.message);

    } finally {

      setRecruiterLoading(false);

    }

  }



  // Load recruiter analytics
  async function loadRecruiterAnalytics() {
    if (!token) return;

    setAnalyticsLoading(true);
    setAnalyticsError("");

    try {
      const response = await fetch(
        `${API_URL}/applications/recruiter/analytics`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not load analytics.");
      }

      setAnalytics(data.analytics || null);
    } catch (err) {
      setAnalyticsError(err.message);
    } finally {
      setAnalyticsLoading(false);
    }
  }

  // Load the correct dashboard for each role
  useEffect(() => {

    if (!token || !user) return;



    if (user.role === "job_seeker") {

      loadApplications();

    } else if (user.role === "recruiter") {

      loadRecruiterJobs();

    }

  }, [token, user]);



  // Login and registration
  function openAuth(mode) {

    setAuthMode(mode);

    setAuthError("");

    setAuthMessage("");

    setPassword("");

  }



  async function handleAuth(event) {

    event.preventDefault();

    setAuthLoading(true);

    setAuthError("");

    setAuthMessage("");



    try {

      const isRegister = authMode === "register";



      const payload = isRegister

        ? {

            full_name: fullName.trim(),

            email: email.trim(),

            password,

            role: authRole,

          }

        : {

            email: email.trim(),

            password,

          };



      const response = await fetch(

        `${API_URL}/auth/${isRegister ? "register" : "login"}`,

        {

          method: "POST",

          headers: {

            "Content-Type": "application/json",

          },

          body: JSON.stringify(payload),

        }

      );



      const data = await response.json();



      if (!response.ok) {

        throw new Error(

          typeof data.detail === "string"

            ? data.detail

            : "Authentication failed."

        );

      }



      if (isRegister) {

        setAuthMode("login");

        setPassword("");

        setAuthMessage("Account created! Please log in.");

      } else {

        if (!data.access_token) {

          throw new Error("Login did not return an access token.");

        }



        localStorage.setItem("talentforge_token", data.access_token);

        setToken(data.access_token);

        setUser(data.user || null);

        setAuthMode("");

        setPassword("");

        setFullName("");

        setActiveTab("home");

      }

    } catch (err) {

      setAuthError(err.message);

    } finally {

      setAuthLoading(false);

    }

  }



  function handleLogout() {

    localStorage.removeItem("talentforge_token");

    setToken("");

    setUser(null);

    setApplications([]);

    setRecruiterJobs([]);

    setRecruiterApplicants([]);

    setSelectedRecruiterJob(null);

    setActiveTab("home");

    setAuthMode("");

  }



  // Apply for a job
  function handleApply(job) {

    if (!user || !token) {

      openAuth("login");

      setAuthMessage("Please log in before applying.");

      return;

    }



    if (user.role !== "job_seeker") {

      alert("Recruiter accounts cannot apply for jobs.");

      return;

    }



    setSelectedJob(job);

    setCoverLetter("");

    setApplicationError("");

    setApplicationMessage("");

  }



  async function handleSubmitApplication(event) {

    event.preventDefault();



    setApplicationLoading(true);

    setApplicationError("");



    try {

      const response = await fetch(`${API_URL}/applications/`, {

        method: "POST",

        headers: {

          "Content-Type": "application/json",

          Authorization: `Bearer ${token}`,

        },

        body: JSON.stringify({

          job_id: selectedJob.id,

          cover_letter: coverLetter.trim() || null,

        }),

      });



      const data = await response.json();



      if (!response.ok) {

        throw new Error(data.detail || "Application failed.");

      }



      setApplicationMessage("Application submitted successfully!");

      await loadApplications();

    } catch (err) {

      setApplicationError(err.message);

    } finally {

      setApplicationLoading(false);

    }

  }



  // Recruiter: create job
  async function handleCreateJob(event) {

    event.preventDefault();



    setPostingJob(true);

    setJobMessage("");

    setRecruiterError("");



    try {

      const response = await fetch(`${API_URL}/jobs`, {

        method: "POST",

        headers: {

          "Content-Type": "application/json",

          Authorization: `Bearer ${token}`,

        },

        body: JSON.stringify({

          title: jobTitle.trim(),

          company: jobCompany.trim(),

          description: jobDescription.trim(),

          required_skills: jobSkills

            .split(",")

            .map((skill) => skill.trim())

            .filter(Boolean),

          location: jobLocation.trim() || null,

        }),

      });



      const data = await response.json();



      if (!response.ok) {

        throw new Error(data.detail || "Could not post job.");

      }



      setJobMessage(`Job posted successfully! Job ID: ${data.job_id}`);

      setJobTitle("");

      setJobCompany("");

      setJobDescription("");

      setJobSkills("");

      setJobLocation("");



      await loadRecruiterJobs();

      await loadJobs();

    } catch (err) {

      setRecruiterError(err.message);

    } finally {

      setPostingJob(false);

    }

  }



  // Recruiter: view applicants
  async function loadRecruiterApplicants(job) {

    setSelectedRecruiterJob(job);

    setApplicantsLoading(true);

    setApplicantsError("");

    setRecruiterApplicants([]);



    try {

      const response = await fetch(

        `${API_URL}/applications/recruiter/jobs/${job.id}/applicants`,

        {

          headers: {

            Authorization: `Bearer ${token}`,

          },

        }

      );



      const data = await response.json();



      if (!response.ok) {

        throw new Error(data.detail || "Could not load applicants.");

      }



      setRecruiterApplicants(data.applicants || []);

    } catch (err) {

      setApplicantsError(err.message);

    } finally {

      setApplicantsLoading(false);

    }

  }



  // Recruiter: shortlist or reject applicant
  async function updateApplicantStatus(applicationId, status) {

    setApplicantsError("");



    try {

      const response = await fetch(

        `${API_URL}/applications/${applicationId}/status`,

        {

          method: "PATCH",

          headers: {

            "Content-Type": "application/json",

            Authorization: `Bearer ${token}`,

          },

          body: JSON.stringify({ status }),

        }

      );



      const data = await response.json();



      if (!response.ok) {

        throw new Error(data.detail || "Could not update application.");

      }



      if (selectedRecruiterJob) {

        await loadRecruiterApplicants(selectedRecruiterJob);

      }

      await loadRecruiterJobs();

    } catch (err) {

      setApplicantsError(err.message);

    }

  }



  function formatStatus(status) {

    return (status || "applied")

      .split("_")

      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))

      .join(" ");

  }



  function statusStyle(status) {

    if (status === "shortlisted" || status === "hired") {

      return { background: "#dcfce7", color: "#166534" };

    }

    if (status === "rejected") {

      return { background: "#fee2e2", color: "#991b1b" };

    }

    if (status === "under_review") {

      return { background: "#fef3c7", color: "#92400e" };

    }

    return { background: "#dbeafe", color: "#1d4ed8" };

  }



  function formatDate(value) {

    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Date unavailable";



    return date.toLocaleDateString("en-IN", {

      day: "numeric",

      month: "short",

      year: "numeric",

    });

  }



  const filteredJobs = jobs.filter((job) => {

    const skills = Array.isArray(job.required_skills)

      ? job.required_skills.join(" ")

      : job.required_skills || "";



    return `${job.title} ${job.company} ${job.location || ""} ${skills}`

      .toLowerCase()

      .includes(search.toLowerCase());

  });



  const totalApplications = applications.length;

  const shortlistedCount = applications.filter(

    (app) => app.status === "shortlisted"

  ).length;

  const underReviewCount = applications.filter(

    (app) => app.status === "under_review"

  ).length;



  const recruiterApplicantCount = recruiterJobs.reduce(

    (total, job) => total + Number(job.applicant_count || 0),

    0

  );



  return (

    <div className="app">

      <header className="navbar">

        <a

          className="brand"

          href="#home"

          onClick={() => setActiveTab("home")}

        >

          <span className="brand-icon">

            <BrainCircuit size={25} />

          </span>

          <span>

            TalentForge <strong>AI</strong>

          </span>

        </a>



        <nav>

          <a href="#home" onClick={() => setActiveTab("home")}>

            Home

          </a>

          <a href="#jobs" onClick={() => setActiveTab("home")}>

            Explore Jobs

          </a>

          <a href="#resume-checker" onClick={() => setActiveTab("home")}>

            Free Resume Check

          </a>



          {user?.role === "job_seeker" && (

            <a href="#applications" onClick={() => setActiveTab("applications")}>

              My Applications

            </a>

          )}



          {user?.role === "recruiter" && (

            <a

              href="#recruiter"

              onClick={() => {

                setActiveTab("recruiter");

                loadRecruiterJobs();

              }}

            >

              Recruiter Dashboard

            </a>

          )}

        </nav>



        {user ? (

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>

            <span style={{ fontSize: 13, fontWeight: 600 }}>

              Hi, {user.full_name || user.email}

            </span>

            <button className="nav-button" onClick={handleLogout}>

              <LogOut size={16} /> Logout

            </button>

          </div>

        ) : (

          <div style={{ display: "flex", gap: 8 }}>

            <button className="nav-button" onClick={() => openAuth("login")}>

              <LogIn size={16} /> Login

            </button>

            <button

              className="primary-button"

              onClick={() => openAuth("register")}

            >

              Register <ArrowRight size={16} />

            </button>

          </div>

        )}

      </header>



      <main>

        {activeTab === "home" && (

          <>

            <section className="hero" id="home">

              <div className="hero-copy">

                <div className="eyebrow">

                  <Sparkles size={15} /> YOUR CAREER, ENHANCED BY AI

                </div>

                <h1>

                  Build your future.

                  <br />

                  <span>Find your next opportunity.</span>

                </h1>

                <p>

                  Discover opportunities, check your resume against real job descriptions,

                  and move forward with clearer career insights from TalentForge AI.

                </p>

                <div className="hero-actions">

                  <a className="primary-button" href="#jobs">

                    Explore opportunities <ArrowRight size={18} />

                  </a>

                  <a className="secondary-button" href="#resume-checker">

                    Check my resume free <Sparkles size={17} />

                  </a>

                </div>

                <div className="hero-note">

                  <Users size={17} /> Free resume checks. No account required.

                </div>

              </div>



              <div className="hero-visual">

                <div className="visual-orbit orbit-one"></div>

                <div className="visual-orbit orbit-two"></div>

                <div className="visual-center">

                  <BrainCircuit size={74} strokeWidth={1.4} />

                </div>

                <div className="floating-card card-top">

                  <Sparkles size={18} />

                  <div>

                    <strong>AI-powered</strong>

                    <small>Career intelligence</small>

                  </div>

                </div>

                <div className="floating-card card-bottom">

                  <TrendingUp size={20} />

                  <div>

                    <strong>Grow your skills</strong>

                    <small>Move forward with confidence</small>

                  </div>

                </div>

              </div>

            </section>



            <section className="features" id="features">

              <div className="section-heading">

                <span className="eyebrow">THE TALENTFORGE ADVANTAGE</span>

                <h2>A smarter way to move forward</h2>

                <p>Tools to help you explore jobs and prepare for what's next.</p>

              </div>

              <div className="feature-grid">

                <article className="feature-card">

                  <span className="feature-icon"><BriefcaseBusiness /></span>

                  <h3>Explore opportunities</h3>

                  <p>Browse available roles and discover opportunities that fit your interests.</p>

                </article>

                <article className="feature-card">

                  <span className="feature-icon"><BrainCircuit /></span>

                  <h3>Career intelligence</h3>

                  <p>Build toward future AI-powered skill and job recommendations.</p>

                </article>

                <article className="feature-card">

                  <span className="feature-icon"><TrendingUp /></span>

                  <h3>Career growth</h3>

                  <p>Keep your next learning and career goals in focus.</p>

                </article>

              </div>

            </section>



            <section className="resume-checker-section" id="resume-checker">

              <PublicResumeChecker />

            </section>



            <section className="jobs-section" id="jobs">

              <div className="section-heading">

                <span className="eyebrow">EXPLORE OPPORTUNITIES</span>

                <h2>Find your next role</h2>

                <p>Jobs are loaded from your TalentForge AI backend.</p>

              </div>



              <div className="search-box">

                <Search size={20} />

                <input

                  placeholder="Search by job title, company, location or skill..."

                  value={search}

                  onChange={(event) => setSearch(event.target.value)}

                />

              </div>



              {loading && <p className="state-message">Loading jobs...</p>}

              {error && <p className="state-message error">{error}</p>}



              {!loading && !error && filteredJobs.length === 0 && (

                <p className="state-message">No matching jobs found.</p>

              )}



              <div className="jobs-grid">

                {filteredJobs.map((job) => {

                  let skills = job.required_skills || [];

                  if (typeof skills === "string") {

                    try {

                      skills = JSON.parse(skills);

                    } catch {

                      skills = [];

                    }

                  }



                  return (

                    <article className="job-card" key={job.id}>

                      <div className="job-card-top">

                        <span className="job-icon"><BriefcaseBusiness /></span>

                        <span className="job-label">OPEN ROLE</span>

                      </div>

                      <h3>{job.title}</h3>

                      <p className="company">{job.company}</p>

                      <p className="location">{job.location || "Location not specified"}</p>

                      <p className="description">{job.description}</p>

                      <div className="skills">

                        {Array.isArray(skills) &&

                          skills.map((skill) => (

                            <span className="skill" key={skill}>{skill}</span>

                          ))}

                      </div>

                      <button

                        className="job-link"

                        onClick={() => handleApply(job)}

                      >

                        Apply Now <ArrowRight size={16} />

                      </button>

                    </article>

                  );

                })}

              </div>

            </section>

          </>

        )}



        {/* Job seeker dashboard */}

        {activeTab === "applications" && user?.role === "job_seeker" && (

          <section className="dashboard-shell" style={panelStyle}>

            <span className="eyebrow">

              <LayoutDashboard size={15} /> CANDIDATE DASHBOARD

            </span>

            <h1>My Applications</h1>

            <p style={{ color: "#64748b" }}>

              Track your job applications and recruitment progress.

            </p>



            <div style={{

              display: "grid",

              gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))",

              gap: 16,

              margin: "28px 0",

            }}>

              <div style={cardStyle}>

                <BriefcaseBusiness />

                <h2>{totalApplications}</h2>

                Total Applications

              </div>

              <div style={cardStyle}>

                <Clock />

                <h2>{underReviewCount}</h2>

                Under Review

              </div>

              <div style={cardStyle}>

                <CheckCircle />

                <h2>{shortlistedCount}</h2>

                Shortlisted

              </div>

            </div>



            <div className="dashboard-tool-wrap">

              <ResumeTools />

            </div>



            <button

              className="nav-button"

              onClick={loadApplications}

              disabled={applicationsLoading}

            >

              <RefreshCw size={16} /> Refresh

            </button>



            {applicationsLoading && <p>Loading applications...</p>}

            {applicationsError && <p style={{ color: "red" }}>{applicationsError}</p>}



            {!applicationsLoading && !applicationsError &&

              applications.length === 0 && (

                <p style={{ marginTop: 25 }}>You haven't applied for any jobs yet.</p>

              )}



            <div style={{ display: "grid", gap: 16, marginTop: 20 }}>

              {applications.map((application) => (

                <article style={cardStyle} key={application.application_id}>

                  <h3>{application.title}</h3>

                  <p>{application.company} · {application.location}</p>

                  <span style={{

                    ...statusStyle(application.status),

                    padding: "7px 13px",

                    borderRadius: 30,

                    fontSize: 12,

                    fontWeight: 700,

                  }}>

                    {formatStatus(application.status)}

                  </span>

                  <p>Applied: {formatDate(application.applied_at)}</p>

                  {application.cover_letter && (

                    <details>

                      <summary>View cover letter</summary>

                      <p>{application.cover_letter}</p>

                    </details>

                  )}

                </article>

              ))}

            </div>

          </section>

        )}



        {/* Recruiter dashboard */}

        {activeTab === "recruiter" && user?.role === "recruiter" && (

          <section className="dashboard-shell" style={panelStyle}>

            <span className="eyebrow">

              <LayoutDashboard size={15} /> RECRUITER WORKSPACE

            </span>

            <h1>Recruiter Dashboard</h1>

            <p style={{ color: "#64748b" }}>

              Manage your job postings and review candidates.

            </p>



            <div style={{

              display: "grid",

              gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))",

              gap: 16,

              margin: "28px 0",

            }}>

              <div style={cardStyle}>

                <BriefcaseBusiness />

                <h2>{recruiterJobs.length}</h2>

                Posted Jobs

              </div>

              <div style={cardStyle}>

                <Users />

                <h2>{recruiterApplicantCount}</h2>

                Total Applicants

              </div>

            </div>



            <div className="recruiter-create-panel" style={{ ...cardStyle, marginBottom: 28 }}>

            <div className="analytics-panel">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <div>
                  <h2 style={{ margin: 0 }}>Recruitment Analytics</h2>
                  <p style={{ color: "#64748b", marginBottom: 0 }}>Live summary of applications for your jobs.</p>
                </div>
                <button className="nav-button" onClick={loadRecruiterAnalytics} disabled={analyticsLoading}>
                  <RefreshCw size={16} /> {analyticsLoading ? "Refreshing..." : "Refresh analytics"}
                </button>
              </div>

              {analyticsError && <p style={{ color: "#dc2626" }}>{analyticsError}</p>}
              {analyticsLoading && !analytics && <p>Loading analytics...</p>}

              {analytics && (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: 12, marginTop: 20 }}>
                    {[
                      { label: "Total jobs", value: analytics.total_jobs, color: "#4f46e5" },
                      { label: "Total applicants", value: analytics.total_applicants, color: "#0891b2" },
                      { label: "Applied", value: analytics.applied, color: "#2563eb" },
                      { label: "Under review", value: analytics.under_review, color: "#d97706" },
                      { label: "Shortlisted", value: analytics.shortlisted, color: "#16a34a" },
                      { label: "Rejected", value: analytics.rejected, color: "#dc2626" },
                      { label: "Hired", value: analytics.hired, color: "#0f766e" },
                    ].map((item) => (
                      <div key={item.label} style={{ padding: 16, border: "1px solid #e2e8f0", borderRadius: 12, background: "#f8fafc" }}>
                        <div style={{ color: "#64748b", fontSize: 13 }}>{item.label}</div>
                        <div style={{ color: item.color, fontSize: 28, fontWeight: 800, marginTop: 6 }}>{Number(item.value || 0)}</div>
                      </div>
                    ))}
                  </div>

                  <div style={{ marginTop: 24 }}>
                    <h3 style={{ marginBottom: 14 }}>Application status overview</h3>
                    {[
                      { label: "Applied", value: analytics.applied, color: "#2563eb" },
                      { label: "Under review", value: analytics.under_review, color: "#d97706" },
                      { label: "Shortlisted", value: analytics.shortlisted, color: "#16a34a" },
                      { label: "Rejected", value: analytics.rejected, color: "#dc2626" },
                      { label: "Hired", value: analytics.hired, color: "#0f766e" },
                    ].map((item) => {
                      const total = Number(analytics.total_applicants || 0);
                      const value = Number(item.value || 0);
                      const percentage = total > 0 ? (value / total) * 100 : 0;
                      return (
                        <div key={item.label} style={{ marginBottom: 13 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 5 }}>
                            <span>{item.label}</span><strong>{value} ({Math.round(percentage)}%)</strong>
                          </div>
                          <div style={{ height: 9, background: "#e2e8f0", borderRadius: 20, overflow: "hidden" }}>
                            <div style={{ width: `${percentage}%`, height: "100%", background: item.color, borderRadius: 20, transition: "width 0.3s" }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

              <h2><Plus size={20} /> Post a New Job</h2>



              <form onSubmit={handleCreateJob}>

                <label style={labelStyle}>

                  Job title

                  <input

                    style={inputStyle}

                    value={jobTitle}

                    onChange={(e) => setJobTitle(e.target.value)}

                    placeholder="Python Developer Intern"

                    required

                  />

                </label>



                <label style={labelStyle}>

                  Company

                  <input

                    style={inputStyle}

                    value={jobCompany}

                    onChange={(e) => setJobCompany(e.target.value)}

                    placeholder="Company name"

                    required

                  />

                </label>



                <label style={labelStyle}>

                  Description

                  <textarea

                    style={inputStyle}

                    value={jobDescription}

                    onChange={(e) => setJobDescription(e.target.value)}

                    rows={4}

                    placeholder="Describe the role and responsibilities"

                    required

                  />

                </label>



                <label style={labelStyle}>

                  Required skills (comma separated)

                  <input

                    style={inputStyle}

                    value={jobSkills}

                    onChange={(e) => setJobSkills(e.target.value)}

                    placeholder="Python, FastAPI, MySQL"

                  />

                </label>



                <label style={labelStyle}>

                  Location

                  <input

                    style={inputStyle}

                    value={jobLocation}

                    onChange={(e) => setJobLocation(e.target.value)}

                    placeholder="Bengaluru"

                  />

                </label>



                {jobMessage && (

                  <p style={{ color: "green" }}>{jobMessage}</p>

                )}

                {recruiterError && (

                  <p style={{ color: "red" }}>{recruiterError}</p>

                )}



                <button

                  type="submit"

                  className="primary-button"

                  disabled={postingJob}

                >

                  {postingJob ? "Posting..." : "Publish Job"}

                  <ArrowRight size={16} />

                </button>

              </form>

            </div>



            <div style={{

              display: "flex",

              justifyContent: "space-between",

              alignItems: "center",

              flexWrap: "wrap",

              gap: 12,

            }}>

              <h2>Your Posted Jobs</h2>

              <button

                className="nav-button"

                onClick={loadRecruiterJobs}

                disabled={recruiterLoading}

              >

                <RefreshCw size={16} /> Refresh

              </button>

            </div>



            {recruiterLoading && <p>Loading your jobs...</p>}



            {!recruiterLoading && recruiterJobs.length === 0 && (

              <p>No jobs posted yet.</p>

            )}



            <div style={{ display: "grid", gap: 16, marginTop: 16 }}>

              {recruiterJobs.map((job) => (

                <article style={cardStyle} key={job.id}>

                  <h3>{job.title}</h3>

                  <p>{job.company} · {job.location}</p>

                  <p>{job.description}</p>

                  <p>

                    <Users size={16} /> {job.applicant_count || 0} Applicants

                  </p>

                  <button

                    className="primary-button"

                    onClick={() => loadRecruiterApplicants(job)}

                  >

                    <Eye size={16} /> View Applicants

                  </button>

                </article>

              ))}

            </div>



            {selectedRecruiterJob && (

              <div style={{ marginTop: 35 }}>

                <div style={{

                  display: "flex",

                  justifyContent: "space-between",

                  alignItems: "center",

                  gap: 12,

                  flexWrap: "wrap",

                }}>

                  <h2>Applicants: {selectedRecruiterJob.title}</h2>

                  <button

                    className="nav-button"

                    onClick={() => {

                      setSelectedRecruiterJob(null);

                      setRecruiterApplicants([]);

                    }}

                  >

                    <X size={16} /> Close

                  </button>

                </div>



                {applicantsLoading && <p>Loading applicants...</p>}

                {applicantsError && (

                  <p style={{ color: "red" }}>{applicantsError}</p>

                )}



                {!applicantsLoading &&

                  !applicantsError &&

                  recruiterApplicants.length === 0 && (

                    <p>No candidates have applied for this job yet.</p>

                  )}



                <div style={{ display: "grid", gap: 16 }}>

                  {recruiterApplicants.map((applicant) => (

                    <article style={cardStyle} key={applicant.application_id}>

                      <h3>{applicant.full_name}</h3>

                      <p>{applicant.email}</p>

                      <p>

                        Application ID: {applicant.application_id}

                      </p>

                      <p>

                        Applied: {formatDate(applicant.applied_at)}

                      </p>

                      <span style={{

                        ...statusStyle(applicant.status),

                        padding: "7px 13px",

                        borderRadius: 30,

                        fontSize: 12,

                        fontWeight: 700,

                      }}>

                        {formatStatus(applicant.status)}

                      </span>



                      {applicant.cover_letter && (

                        <details style={{ marginTop: 15 }}>

                          <summary>Read cover letter</summary>

                          <p style={{ whiteSpace: "pre-wrap" }}>

                            {applicant.cover_letter}

                          </p>

                        </details>

                      )}



                      <div style={{

                        display: "flex",

                        gap: 10,

                        flexWrap: "wrap",

                        marginTop: 18,

                      }}>

                        <button

                          className="primary-button"

                          onClick={() =>

                            updateApplicantStatus(

                              applicant.application_id,

                              "shortlisted"

                            )

                          }

                        >

                          <UserCheck size={16} /> Shortlist

                        </button>



                        <button

                          className="nav-button"

                          onClick={() =>

                            updateApplicantStatus(

                              applicant.application_id,

                              "rejected"

                            )

                          }

                        >

                          <XCircle size={16} /> Reject

                        </button>



                        <button

                          className="nav-button"

                          onClick={() =>

                            updateApplicantStatus(

                              applicant.application_id,

                              "under_review"

                            )

                          }

                        >

                          Mark Under Review

                        </button>

                      </div>

                    </article>

                  ))}

                </div>

              </div>

            )}

          </section>

        )}

      </main>



      <footer className="footer">

        <a className="brand" href="#home" onClick={() => setActiveTab("home")}>

          <span className="brand-icon"><BrainCircuit size={22} /></span>

          <span>TalentForge <strong>AI</strong></span>

        </a>

        <p>Building better connections between people and opportunities.</p>

        <span>© {new Date().getFullYear()} TalentForge AI</span>

      </footer>



      {/* Login and registration modal */}

      {authMode && (

        <div

          onClick={(event) => {

            if (event.target === event.currentTarget) setAuthMode("");

          }}

          style={{

            position: "fixed",

            inset: 0,

            background: "rgba(15,23,42,0.65)",

            display: "flex",

            alignItems: "center",

            justifyContent: "center",

            padding: 16,

            zIndex: 1000,

            overflowY: "auto",

          }}

        >

          <div style={{

            background: "#fff",

            color: "#17243b",

            width: "100%",

            maxWidth: 430,

            padding: 32,

            borderRadius: 18,

            position: "relative",

            boxSizing: "border-box",

            margin: "auto",

          }}>

            <button

              type="button"

              onClick={() => setAuthMode("")}

              style={{

                position: "absolute",

                top: 16,

                right: 16,

                background: "transparent",

                border: "none",

                cursor: "pointer",

              }}

            >

              <X size={22} />

            </button>



            <div style={{ textAlign: "center", marginBottom: 24 }}>

              <BrainCircuit size={35} />

              <h2>{authMode === "register" ? "Create your account" : "Welcome back"}</h2>

              <p style={{ color: "#64748b" }}>

                Sign in or create your TalentForge AI account.

              </p>

            </div>



            {authMessage && <p style={{ color: "green" }}>{authMessage}</p>}

            {authError && <p style={{ color: "red" }}>{authError}</p>}



            <form onSubmit={handleAuth}>

              {authMode === "register" && (

                <>

                  <label style={labelStyle}>

                    Full name

                    <input

                      style={inputStyle}

                      value={fullName}

                      onChange={(e) => setFullName(e.target.value)}

                      required

                      minLength={2}

                    />

                  </label>



                  <label style={labelStyle}>

                    Account type

                    <select

                      style={inputStyle}

                      value={authRole}

                      onChange={(e) => setAuthRole(e.target.value)}

                    >

                      <option value="job_seeker">Job Seeker</option>

                      <option value="recruiter">Recruiter</option>

                    </select>

                  </label>

                </>

              )}



              <label style={labelStyle}>

                Email address

                <input

                  type="email"

                  style={inputStyle}

                  value={email}

                  onChange={(e) => setEmail(e.target.value)}

                  required

                />

              </label>



              <label style={labelStyle}>

                Password

                <input

                  type="password"

                  style={inputStyle}

                  value={password}

                  onChange={(e) => setPassword(e.target.value)}

                  required

                  minLength={authMode === "register" ? 8 : undefined}

                />

              </label>



              <button

                type="submit"

                className="primary-button"

                disabled={authLoading}

                style={{ width: "100%", justifyContent: "center" }}

              >

                {authLoading

                  ? "Please wait..."

                  : authMode === "register"

                    ? "Create Account"

                    : "Login"}

                {authMode === "register"

                  ? <UserPlus size={17} />

                  : <LogIn size={17} />}

              </button>

            </form>



            <p style={{ textAlign: "center", marginTop: 22 }}>

              {authMode === "register"

                ? "Already have an account? "

                : "Don't have an account? "}

              <button

                type="button"

                onClick={() => {

                  setAuthMode(authMode === "register" ? "login" : "register");

                  setAuthError("");

                  setAuthMessage("");

                  setPassword("");

                }}

                style={{

                  border: "none",

                  background: "none",

                  color: "#4f46e5",

                  fontWeight: 700,

                  cursor: "pointer",

                }}

              >

                {authMode === "register" ? "Login" : "Register"}

              </button>

            </p>

          </div>

        </div>

      )}



      {/* Job application modal */}

      {selectedJob && (

        <div style={{

          position: "fixed",

          inset: 0,

          background: "rgba(15,23,42,0.65)",

          display: "flex",

          alignItems: "center",

          justifyContent: "center",

          padding: 16,

          zIndex: 1100,

        }}>

          <div style={{

            background: "#fff",

            color: "#17243b",

            padding: 28,

            borderRadius: 16,

            width: "100%",

            maxWidth: 500,

            boxSizing: "border-box",

          }}>

            <button

              type="button"

              onClick={() => setSelectedJob(null)}

              style={{ float: "right" }}

            >

              <X size={20} />

            </button>



            <h2>Apply for {selectedJob.title}</h2>

            <p>{selectedJob.company}</p>



            {applicationMessage ? (

              <>

                <p style={{ color: "green" }}>{applicationMessage}</p>

                <button

                  className="primary-button"

                  onClick={() => setSelectedJob(null)}

                >

                  Done

                </button>

              </>

            ) : (

              <form onSubmit={handleSubmitApplication}>

                <label style={labelStyle}>

                  Cover letter (optional)

                  <textarea

                    style={inputStyle}

                    rows={6}

                    maxLength={5000}

                    value={coverLetter}

                    onChange={(e) => setCoverLetter(e.target.value)}

                    placeholder="Explain why you're a good fit..."

                  />

                </label>



                {applicationError && (

                  <p style={{ color: "red" }}>{applicationError}</p>

                )}



                <button

                  className="primary-button"

                  type="submit"

                  disabled={applicationLoading}

                >

                  {applicationLoading ? "Submitting..." : "Submit Application"}

                </button>

              </form>

            )}

          </div>

        </div>

      )}

    </div>

  );

}



export default App;
