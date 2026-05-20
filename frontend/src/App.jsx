import CaseRiskScore from "./modules/CaseRiskScore";
import ReactMarkdown from "react-markdown";
import { useEffect, useMemo, useState } from "react";
import "./App.css";
import JudgmentPrediction from "./modules/JudgmentPrediction";
import CourtroomPractice from "./modules/CourtroomPractice";
import ContractAnalyzer from "./modules/ContractAnalyzer";
import ComplianceChecker from "./modules/ComplianceChecker";
import { BrowserRouter, Route, Routes, useNavigate } from "react-router-dom";
import Login from "./auth/Login";
import Signup from "./auth/Signup";
import ForgotPassword from "./auth/ForgotPassword";
import { apiFetch } from "./auth/authApi";
import ProtectedRoute from "./auth/ProtectedRoute";
import { useAuth } from "./auth/AuthContext";
import { useToast } from "./ui/ToastProvider";
const Dashboard = () => {
  const apiBaseUrl =
    import.meta.env.VITE_API_BASE_URL ||
    "http://127.0.0.1:8000";
  const { user, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const displayName = user?.full_name || user?.email || "User";
  const profileRole = user?.role || "Member";
  const initials = useMemo(() => {
    const source = displayName.trim();
    if (!source) return "U";
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }, [displayName]);

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      setProfileOpen(false);
      navigate("/login", { replace: true });
    }
  };

  useEffect(() => {
    const handleClose = (event) => {
      if (!event.target.closest(".sidebar-profile")) {
        setProfileOpen(false);
      }
    };

    if (profileOpen) {
      document.addEventListener("click", handleClose);
    }

    return () => document.removeEventListener("click", handleClose);
  }, [profileOpen]);


  const [query, setQuery] = useState("");
  const [response, setResponse] = useState("");
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [file, setFile] = useState(null);
  const [uploaded, setUploaded] = useState(false);
  const [activeModule, setActiveModule] = useState("Legal Research");

  const selectModule = (moduleName) => {
    setActiveModule(moduleName);
    if (typeof window !== "undefined") {
      const slug = moduleName.toLowerCase().replace(/\s+/g, "-");
      window.history.replaceState(null, "", `#${slug}`);
      window.localStorage.setItem("cortex.activeModule", moduleName);
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash.replace("#", "").trim();
    const saved = window.localStorage.getItem("cortex.activeModule");
    const fromHash = hash
      ? hash.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase())
      : "";

    if (fromHash) {
      setActiveModule(fromHash);
    } else if (saved) {
      setActiveModule(saved);
    }

    const onHashChange = () => {
      const updated = window.location.hash.replace("#", "").trim();
      if (!updated) return;
      const normalized = updated
        .replace(/-/g, " ")
        .replace(/\b\w/g, (m) => m.toUpperCase());
      setActiveModule(normalized);
      window.localStorage.setItem("cortex.activeModule", normalized);
    };

    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const handleSubmit = async () => {
    if (!query.trim()) return;

    setLoading(true);
    setError("");
    setResponse("");

    try {
      if (file && !uploaded) {
        const formData = new FormData();

        formData.append("file", file);

        await apiFetch("/upload-document", {
          method: "POST",
          body: formData,
        });

        setUploaded(true);
        addToast({
          title: "Upload complete",
          message: "Document indexed for retrieval.",
          type: "success",
        });
      }
      
      const data = await apiFetch("/legal-query", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: query,
        }),
      });

      setResponse(data.answer.answer);
      setSources(data.answer.sources || []);
      addToast({
        title: "Analysis ready",
        message: "Legal response generated.",
        type: "success",
      });
    } catch (err) {
      if (err.status === 401) {
        addToast({
          title: "Session expired",
          message: "Please sign in again.",
          type: "error",
        });
        handleLogout();
        return;
      }
      const message = err.message || "Request failed";
      setError(message);
      addToast({
        title: "Request failed",
        message,
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="layout">

      {/* LEFT SIDEBAR */}

      <div className="sidebar">

        <div className="sidebar-title">
          CORTEX
        </div>

        <div className="sidebar-profile">
          <button
            className="sidebar-profile-button"
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            aria-expanded={profileOpen}
          >
            <div className="sidebar-avatar">{initials}</div>
            <div className="sidebar-profile-meta">
              <div className="sidebar-profile-name">{displayName}</div>
              <div className="sidebar-profile-role">{profileRole}</div>
            </div>
            <span className="sidebar-profile-caret">▾</span>
          </button>

          {profileOpen && (
            <div className="sidebar-profile-menu">
              <button
                className="sidebar-profile-item sidebar-profile-logout"
                type="button"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          )}
        </div>

        <div className="sidebar-menu">

          <div
            className={`sidebar-menu-item ${
              activeModule === "Legal Research" ? "active" : ""
            }`}
            onClick={() => selectModule("Legal Research")}
          >
            Legal Research
          </div>

          <div
            className={`sidebar-menu-item ${
              activeModule === "Case Risk Score" ? "active" : ""
            }`}
            onClick={() => selectModule("Case Risk Score")}
          >
            Case Risk Score
          </div>

          <div
            className={`sidebar-menu-item ${
              activeModule === "Judgment Prediction" ? "active" : ""
            }`}
            onClick={() => selectModule("Judgment Prediction")}
          >
            Judgment Prediction
          </div>

          <div
            className={`sidebar-menu-item ${
              activeModule === "Courtroom Practice" ? "active" : ""
            }`}
            onClick={() => selectModule("Courtroom Practice")}
          >
            Courtroom Practice
          </div>

          <div
            className={`sidebar-menu-item ${
              activeModule === "Contract Analyzer" ? "active" : ""
            }`}
            onClick={() => selectModule("Contract Analyzer")}
          >
            Contract Analyzer
          </div>

          <div
            className={`sidebar-menu-item ${
              activeModule === "Compliance Checker" ? "active" : ""
            }`}
            onClick={() => selectModule("Compliance Checker")}
          >
            Compliance Checker
          </div>

        </div>

      </div>

      {/* MAIN CONTENT */}

      <div className="main-content">

        {/* CHAT AREA */}

        <div
          className={`chat-area ${
            activeModule === "Courtroom Practice"
              ? "courtroom-active"
              : ""
          }`}
        >

          {/* LEGAL RESEARCH */}

          {activeModule === "Legal Research" && (
            <>

              {!response && (
                <div className="welcome-section">

                  <h1 className="welcome-title">
                    CORTEX Legal RAG Assistant
                  </h1>

                  <p className="welcome-subtitle">
                    Grounded legal reasoning using uploaded documents,
                    semantic retrieval, and citation-based responses.
                  </p>

                  <div className="suggestions">

                    <div
                      className="suggestion-card"
                      onClick={() =>
                        setQuery("Summarize this legal document")
                      }
                    >
                      Summarize this legal document
                    </div>

                    <div
                      className="suggestion-card"
                      onClick={() =>
                        setQuery("What are the important sections?")
                      }
                    >
                      What are the important sections?
                    </div>

                    <div
                      className="suggestion-card"
                      onClick={() =>
                        setQuery("What legal risks are mentioned?")
                      }
                    >
                      What legal risks are mentioned?
                    </div>

                  </div>

                  {file && (
                    <div className="uploaded-file">
                      📄 {file.name} uploaded and indexed for retrieval
                    </div>
                  )}

                </div>
              )}

              {query && response && (
                <div className="user-message">
                  {query}
                </div>
              )}

              {response && (
                <div className="assistant-message">

                  <div className="retrieval-header">
                    Retrieved Legal Analysis
                  </div>

                  <ReactMarkdown>
                    {response}
                  </ReactMarkdown>

                  {sources.length > 0 && (
                    <div className="sources-section">

                      <h4>Retrieved Sources</h4>

                      <ul>
                        {sources.map((source, index) => (
                          <li key={index}>
                            {source.file} — Chunk {source.chunk}
                          </li>
                        ))}
                      </ul>

                    </div>
                  )}

                </div>
              )}

            </>
          )}


          {/* CASE RISK SCORE */}

          {activeModule === "Case Risk Score" && (
            <CaseRiskScore
              file={file}
              setFile={setFile}
              apiBaseUrl={apiBaseUrl}
            />
          )}

          {/* JUDGMENT PREDICTION */}

          {activeModule === "Judgment Prediction" && (
            <JudgmentPrediction />
          )}

          {/* COURTROOM PRACTICE */}

          {activeModule === "Courtroom Practice" && (
            <CourtroomPractice />
          )}
          

          {/* CONTRACT ANALYZER */}

          {activeModule === "Contract Analyzer" && (
            <ContractAnalyzer />
          )}

          {/* COMPLIANCE CHECKER */}

          {activeModule === "Compliance Checker" && (
            <ComplianceChecker />
          )}

        </div>
        

        {/* INPUT AREA */}

        {(activeModule === "Legal Research") && (

          <div className="input-section">

            <div className="chat-input-container">

              <label className="upload-button">

                +

                <input
                  type="file"
                  accept=".pdf"
                  hidden
                  onChange={(e) => {
                    setFile(e.target.files[0]);
                    setUploaded(false);
                  }}
                />

              </label>

              <textarea
                placeholder="Ask legal questions grounded in uploaded documents..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                rows={1}
                className="query-box"
              />

              <button
                onClick={handleSubmit}
                disabled={loading}
                className="send-button"
              >
                {loading ? "..." : "→"}
              </button>

            </div>

            {loading && (
              <div className="loading-text">
                Retrieving relevant legal chunks and generating grounded response...
              </div>
            )}

            {error && (
              <div className="error-text">
                {error}
              </div>
            )}

          </div>
        )}

      </div>

      {activeModule === "Legal Research" && (
        <div className="retrieval-panel">

          <div className="retrieval-title">
            Retrieved Context
          </div>

          {sources.length > 0 ? (
            sources.map((source, index) => (
              <div
                key={index}
                className="retrieval-card"
              >
                <div className="retrieval-file">
                  {source.file}
                </div>

                <div className="retrieval-chunk">
                  Chunk {source.chunk}
                </div>

                <div className="retrieval-score">
                  Relevance: High
                </div>
              </div>
            ))
          ) : (
            <div className="empty-retrieval">
              Retrieved legal documents and citations will appear here.
            </div>
          )}

        </div>
      )}
     

    </div>
  );
};



export default function App() {
  return (
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}