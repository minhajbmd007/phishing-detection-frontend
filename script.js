async function checkPhishing() {
    const urlInput = document.getElementById("url");
    const textInput = document.getElementById("text");

    const url = urlInput.value.trim();
    const text = textInput ? textInput.value.trim() : "";

    if (!url) {
        alert("Please enter a URL to analyze.");
        return;
    }

    // UI elements
    const resultCard = document.getElementById("result-card");
    const detailsCard = document.getElementById("details-card");
    const decisionBadge = document.getElementById("decision-badge");
    const finalRiskEl = document.getElementById("final-risk");
    const riskLevelEl = document.getElementById("risk-level");
    const riskFill = document.getElementById("risk-fill");
    const explanationEl = document.getElementById("explanation");

    // Reset UI
    resultCard.classList.remove("hidden");
    detailsCard.classList.add("hidden");
    decisionBadge.className = "badge";
    decisionBadge.textContent = "Analyzing...";
    riskFill.style.width = "0%";
    explanationEl.textContent = "";

    try {
        const response = await fetch(
            "https://phishing-detection-backend-hzi0.onrender.com/predict",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    text: text,
                    url: url
                })
            }
        );

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();

        const decision = data.decision;
        const explanation = data.explanation;

        // Show details
        detailsCard.classList.remove("hidden");

        // -----------------------------
        // Decision Badge
        // -----------------------------
        decisionBadge.textContent = decision;

        if (decision === "PHISHING") {
            decisionBadge.classList.add("phishing");
        } else {
            decisionBadge.classList.add("legitimate");
        }

        // -----------------------------
        // Risk Score & Level
        // -----------------------------
        const riskScore = explanation.final_risk;
        const riskLevel = explanation.risk_level;

        finalRiskEl.textContent = riskScore.toFixed(2);
        riskLevelEl.textContent = riskLevel;

        // -----------------------------
        // Risk Bar
        // -----------------------------
        const riskPercent = Math.min(riskScore * 100, 100);
        riskFill.style.width = riskPercent + "%";

        if (riskScore >= 0.75) {
            riskFill.style.backgroundColor = "#d93025"; // red
        } else if (riskScore >= 0.4) {
            riskFill.style.backgroundColor = "#f9ab00"; // orange
        } else {
            riskFill.style.backgroundColor = "#188038"; // green
        }

        // -----------------------------
        // Explanation (pretty print)
        // -----------------------------
        explanationEl.textContent = JSON.stringify(explanation, null, 2);

    } catch (error) {
        console.error(error);
        decisionBadge.textContent = "ERROR";
        decisionBadge.classList.add("phishing");
        explanationEl.textContent =
            "Unable to connect to the API. The server may be waking up. Please try again in a few seconds.";
    }
}
