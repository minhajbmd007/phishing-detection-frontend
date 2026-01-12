/* =========================================================
   DEADLINK — Frontend Controller
========================================================= */

/* -------------------------------
   PHISHING CHECK
-------------------------------- */
async function checkPhishing() {
    const urlInput = document.getElementById("url");
    const textInput = document.getElementById("text");

    const url = urlInput.value.trim();
    const text = textInput ? textInput.value.trim() : "";

    if (!url) {
        urlInput.focus();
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

    // -----------------------------
    // RESET + SCANNING STATE
    // -----------------------------
    resultCard.classList.remove("hidden");
    detailsCard.classList.add("hidden");

    decisionBadge.className = "badge scanning";
    decisionBadge.textContent = "SCANNING";

    finalRiskEl.textContent = "—";
    riskLevelEl.textContent = "—";

    riskFill.style.width = "0%";
    riskFill.style.backgroundColor = "#ffffff";

    explanationEl.textContent =
        "Analyzing URL structure, live webpage behavior, and brand impersonation signals…";

    try {
        const response = await fetch(
            "https://phishing-detection-backend-hzi0.onrender.com/predict",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text, url })
            }
        );

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();

        // Artificial delay for premium UX
        setTimeout(() => renderResult(data), 700);

    } catch (error) {
        console.error(error);

        decisionBadge.className = "badge phishing";
        decisionBadge.textContent = "ERROR";

        explanationEl.textContent =
            "Unable to reach the backend.\nThe server may be starting up.\nPlease retry in a few seconds.";
    }
}

/* -------------------------------
   RENDER RESULT
-------------------------------- */
function renderResult(data) {
    const decisionBadge = document.getElementById("decision-badge");
    const finalRiskEl = document.getElementById("final-risk");
    const riskLevelEl = document.getElementById("risk-level");
    const riskFill = document.getElementById("risk-fill");
    const detailsCard = document.getElementById("details-card");
    const explanationEl = document.getElementById("explanation");

    const decision = data.decision;
    const explanation = data.explanation;

    // -----------------------------
    // DECISION BADGE
    // -----------------------------
    decisionBadge.className = "badge";
    decisionBadge.textContent = decision;

    if (decision === "PHISHING") {
        decisionBadge.classList.add("phishing");
    } else {
        decisionBadge.classList.add("legitimate");
    }

    // -----------------------------
    // RISK SCORE
    // -----------------------------
    const riskScore = explanation.final_risk;
    const riskLevel = explanation.risk_level;

    finalRiskEl.textContent = riskScore.toFixed(2);
    riskLevelEl.textContent = riskLevel;

    // -----------------------------
    // RISK BAR
    // -----------------------------
    const riskPercent = Math.min(riskScore * 100, 100);
    riskFill.style.width = riskPercent + "%";

    if (riskScore >= 0.75) {
        riskFill.style.backgroundColor = "#ff3b3b";
    } else if (riskScore >= 0.4) {
        riskFill.style.backgroundColor = "#f9ab00";
    } else {
        riskFill.style.backgroundColor = "#00ff88";
    }

    // -----------------------------
    // DETAILS
    // -----------------------------
    detailsCard.classList.remove("hidden");
    explanationEl.textContent = JSON.stringify(explanation, null, 2);
}

/* =========================================================
   HERO SLIDER (FEATURE EXPLAINER)
========================================================= */

let currentSlide = 0;

function initHeroSlider() {
    const slides = document.querySelectorAll(".slide");
    const dots = document.querySelectorAll(".dot");

    if (slides.length === 0) return;

    function showSlide(index) {
        slides.forEach((slide, i) => {
            slide.classList.toggle("active", i === index);
        });

        dots.forEach((dot, i) => {
            dot.classList.toggle("active", i === index);
        });
    }

    showSlide(currentSlide);

    setInterval(() => {
        currentSlide = (currentSlide + 1) % slides.length;
        showSlide(currentSlide);
    }, 4200);
}

/* =========================================================
   PAGE INIT
========================================================= */
document.addEventListener("DOMContentLoaded", () => {
    initHeroSlider();
});
