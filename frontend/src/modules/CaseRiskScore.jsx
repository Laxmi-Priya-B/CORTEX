export default function CaseRiskScore({
  file,
  setQuery,
}) {
  return (
    <div className="module-placeholder">

      <h1>Case Risk Score</h1>

      <p>
        Analyze uploaded legal documents for missing evidence,
        weak arguments, and litigation risks.
      </p>

      <div className="suggestions">

        <div
          className="suggestion-card"
          onClick={() =>
            setQuery(
              "Identify missing evidence and weak legal arguments in this case"
            )
          }
        >
          Identify missing evidence
        </div>

        <div
          className="suggestion-card"
          onClick={() =>
            setQuery(
              "Analyze litigation risks and unsupported claims"
            )
          }
        >
          Analyze litigation risks
        </div>

      </div>

      {file && (
        <div className="uploaded-file">
          📄 {file.name} uploaded for risk analysis
        </div>
      )}

    </div>
  );
}