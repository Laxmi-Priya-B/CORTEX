import CaseRiskScore from "./modules/CaseRiskScore";
import ReactMarkdown from "react-markdown";
import { useState } from "react";
import "./App.css";
import JudgmentPrediction from "./modules/JudgmentPrediction";
import CourtroomPractice from "./modules/CourtroomPractice";
import ContractAnalyzer from "./modules/ContractAnalyzer";
import ComplianceChecker from "./modules/ComplianceChecker";
export default function App() {
  const apiBaseUrl =
    import.meta.env.VITE_API_BASE_URL ||
    "http://127.0.0.1:8000";

  const [query, setQuery] = useState("");
  const [response, setResponse] = useState("");
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [file, setFile] = useState(null);
  const [uploaded, setUploaded] = useState(false);
  const [activeModule, setActiveModule] = useState("Legal Research");

  const handleSubmit = async () => {
    if (!query.trim()) return;

    setLoading(true);
    setError("");
    setResponse("");

    try {
      if (file && !uploaded) {
        const formData = new FormData();

        formData.append("file", file);

        await fetch(`${apiBaseUrl}/upload-document`, {
          method: "POST",
          body: formData,
        });

        setUploaded(true);
      }
      
      const res = await fetch(`${apiBaseUrl}/legal-query`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: query,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to fetch response");
      }

      const data = await res.json();

      setResponse(data.answer.answer);
      setSources(data.answer.sources || []);
    } catch (err) {
      setError(err.message);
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

        <div className="sidebar-menu">

          <div
            className={`sidebar-menu-item ${
              activeModule === "Legal Research" ? "active" : ""
            }`}
            onClick={() => setActiveModule("Legal Research")}
          >
            Legal Research
          </div>

          <div
            className={`sidebar-menu-item ${
              activeModule === "Case Risk Score" ? "active" : ""
            }`}
            onClick={() => setActiveModule("Case Risk Score")}
          >
            Case Risk Score
          </div>

          <div
            className={`sidebar-menu-item ${
              activeModule === "Judgment Prediction" ? "active" : ""
            }`}
            onClick={() => setActiveModule("Judgment Prediction")}
          >
            Judgment Prediction
          </div>

          <div
            className={`sidebar-menu-item ${
              activeModule === "Courtroom Practice" ? "active" : ""
            }`}
            onClick={() => setActiveModule("Courtroom Practice")}
          >
            Courtroom Practice
          </div>

          <div
            className={`sidebar-menu-item ${
              activeModule === "Contract Analyzer" ? "active" : ""
            }`}
            onClick={() => setActiveModule("Contract Analyzer")}
          >
            Contract Analyzer
          </div>

          <div
            className={`sidebar-menu-item ${
              activeModule === "Compliance Checker" ? "active" : ""
            }`}
            onClick={() => setActiveModule("Compliance Checker")}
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
}