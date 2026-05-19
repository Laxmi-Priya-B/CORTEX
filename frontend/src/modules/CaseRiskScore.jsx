import { useState, useEffect } from "react";
import "./CaseRiskScore.css";

export default function CaseRiskScore({ file, setFile, apiBaseUrl }) {
  const [uploaded, setUploaded] = useState(false);
  const [uploadedFilename, setUploadedFilename] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!file) {
      setUploaded(false);
      setUploadedFilename("");
      setResult(null);
    }
  }, [file]);

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (f) {
      setFile(f);
      setUploaded(false);
      setUploadedFilename("");
      setResult(null);
      setError("");
    }
  };

  const uploadIfNeeded = async () => {
    if (!file) return;
    if (uploaded) return;

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`${apiBaseUrl}/upload-document`, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      let detail = "Upload failed";
      try {
        const payload = await res.json();
        detail = payload.detail || payload.error || detail;
      } catch {
        const text = await res.text();
        if (text) detail = text;
      }
      throw new Error(detail);
    }

    const data = await res.json();

    setUploaded(true);
    setUploadedFilename(data.filename || file.name);
  };

  const handleAnalyze = async () => {
    setError("");
    setResult(null);

    if (!file) {
      setError("Please upload a case PDF before analyzing.");
      return;
    }

    setLoading(true);

    try {
      await uploadIfNeeded();

      const res = await fetch(`${apiBaseUrl}/case-risk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: uploadedFilename || file.name }),
      });

      if (!res.ok) {
        let detail = "Risk analysis failed";
        try {
          const payload = await res.json();
          detail = payload.detail || payload.error || detail;
        } catch {
          const text = await res.text();
          if (text) detail = text;
        }
        throw new Error(detail);
      }

      const data = await res.json();

      setResult(data || {});
    } catch (err) {
      setError(err.message || String(err));
    } finally {
      setLoading(false);
    }
  };

  const pct = Math.min(100, Math.max(0, result?.risk_score ?? 0));

  return (
    <div className="case-risk-container">

      <div className="case-risk-header">
        <h2>Case Risk Score</h2>

        <div className="controls">

          <label className="upload-btn">
            Upload Case
            <input type="file" accept=".pdf" onChange={handleFileChange} hidden />
          </label>

          {file && <div className="filename">{file.name}</div>}

          <button
            className="analyze-btn"
            onClick={handleAnalyze}
            disabled={loading}
          >
            {loading ? "Analyzing…" : "Analyze Risk"}
          </button>

        </div>

      </div>

      {error && <div className="error-text">{error}</div>}

      <div className="case-risk-body">

        <div className="left-column">

          <div className="risk-summary-card">

            <div className="risk-circle" style={{ background: `conic-gradient(var(--danger) ${pct}%, var(--muted) ${pct}% 100%)` }}>
              <div className="risk-number">{pct}%</div>
            </div>

            <div className="risk-meta">
              <div className={`risk-badge ${result?.risk_level?.toLowerCase() || "unknown"}`}>
                {result?.risk_level || (pct > 70 ? "High" : pct > 40 ? "Medium" : "Low")}
              </div>

              <div className="predicted-strength">
                <strong>Predicted Case Strength:</strong>
                <div>{result?.case_strength || "—"}</div>
              </div>
            </div>

          </div>

          <div className="key-factors">
            <h4>Key Risk Factors</h4>
            <div className="factors-grid">
              {(result?.key_risk_factors || [])[0] ? (
                result.key_risk_factors.map((f, i) => (
                  <div key={i} className="factor-card">
                    <div className="factor-title">{f.title || `Factor ${i + 1}`}</div>
                    <div className="factor-desc">{f.description || f}</div>
                  </div>
                ))
              ) : (
                <div className="empty">Key risk factors will appear after analysis.</div>
              )}
            </div>
          </div>

          <div className="evidence-strength">
            <h4>Evidence Strength</h4>
            <div className="evidence-list">
              {result?.evidence_strength ? (
                Object.entries(result.evidence_strength).map(([k, v]) => (
                  <div key={k} className="evidence-row">
                    <div className="evidence-key">{k}</div>
                    <div className="evidence-value">{v}</div>
                  </div>
                ))
              ) : (
                <div className="empty">Evidence strength indicators will appear here.</div>
              )}
            </div>
          </div>

        </div>

        <div className="right-column">

          <div className="ai-analysis">
            <h4>AI Legal Analysis</h4>
            <div className="analysis-text">
              {result?.analysis_summary || "AI analysis summary will appear here after running analysis."}
            </div>
          </div>

          <div className="similar-precedents">
            <h4>Similar Legal Precedents</h4>
            {result?.similar_precedents?.length > 0 ? (
              result.similar_precedents.map((p, i) => (
                <div key={i} className="precedent-card">
                  <div className="precedent-title">{p.title || p.case}</div>
                  <div className="precedent-meta">{p.citation || p.cite || "—"}</div>
                </div>
              ))
            ) : (
              <div className="empty">Similar precedents will be listed here.</div>
            )}
          </div>

          <div className="recommendations">
            <h4>Recommendations</h4>
            <div className="recommendation-text">
              {result?.recommendations || "Recommendations will be suggested by the AI."}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}