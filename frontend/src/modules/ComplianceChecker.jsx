import { useState } from "react";
import "./ContractAnalyzer.css";

export default function ComplianceChecker() {
  const apiBaseUrl =
    import.meta.env.VITE_API_BASE_URL ||
    "http://127.0.0.1:8000";
  const [contractFile, setContractFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleCheckCompliance = async () => {
    if (!contractFile) return;

    const formData = new FormData();

    formData.append("file", contractFile);

    try {
      setLoading(true);

      const res = await fetch(
        `${apiBaseUrl}/analyze-contract`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await res.json();

      setAnalysis(data);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="contract-page">
      <div className="contract-top">
        <h1 className="contract-title">
          Compliance Checker
        </h1>

        <p className="contract-subtitle">
          Upload a contract to generate a compliance score
          and identify key issues.
        </p>

        <div className="contract-upload-section">
          <label className="contract-upload-box">
            Upload Contract PDF

            <input
              type="file"
              accept=".pdf"
              hidden
              onChange={(e) =>
                setContractFile(e.target.files[0])
              }
            />
          </label>

          {contractFile && (
            <div className="uploaded-contract">
              📄 {contractFile.name}
            </div>
          )}

          <button
            className="analyze-button"
            onClick={handleCheckCompliance}
          >
            {loading ? "Checking..." : "Check Compliance"}
          </button>
        </div>
      </div>

      {analysis?.error && (
        <div className="contract-error">
          {analysis.error}
        </div>
      )}

      {analysis && (
        <div className="contract-summary-card">
          <div className="summary-top">
            <h2>Compliance Summary</h2>

            <span className="summary-status">
              {analysis.summary.status}
            </span>
          </div>

          <div className="summary-grid">
            <div className="summary-item">
              <h3>
                {analysis.summary.clausesDetected}
              </h3>

              <p>Clauses Detected</p>
            </div>

            <div className="summary-item">
              <h3>
                {analysis.summary.criticalRisks}
              </h3>

              <p>Critical Risks</p>
            </div>

            <div className="summary-item">
              <h3>
                {analysis.summary.complianceScore}%
              </h3>

              <p>Compliance Score</p>
            </div>
          </div>

          <div className="summary-points">
            {analysis.points.map((point, index) => (
              <div
                key={index}
                className="summary-point"
              >
                • {point}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}