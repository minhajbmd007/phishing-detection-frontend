/* =========================================================
   DEADLINK — Frontend Controller (Enhanced v5 + Power Tools)
   ---------------------------------------------------------
   This file controls:
   - User interactions
   - API communication with backend
   - UI state updates
   - Scan history management
   - Explainable AI rendering
   - Hero slider behavior
========================================================= */

/* Stores recent scan history in memory (session-based) */
const scanHistory = [];

/* Maximum number of scans shown in history */
const MAX_HISTORY = 5;

/* Stores the most recent scan result for copy / export */
let lastResult = null;

/* =========================================================
   PHISHING CHECK
   Handles input validation, API request, and UI locking
========================================================= */
async function checkPhishing() {
    const urlInput = document.getElementById("url");
    const textInput = document.getElementById("text");
    const btn = document.querySelector(".analyze-btn");

    /* Read and sanitize inputs */
    let url = urlInput.value.trim();
    const text = textInput ? textInput.value.trim() : "";

    /* Require URL input */
    if (!url) {
        urlInput.focus();
        return;
    }

    /* Normalize URL by enforcing protocol */
    if (!/^https?:\/\//i.test(url)) {
        url = "https://" + url;
        urlInput.value = url;
    }

    /* UI elements for result rendering */
    const resultCard = document.getElementById("result-card");
    const detailsCard = document.getElementById("details-card");
    const decisionBadge = document.getElementById("decision-badge");
    const finalRiskEl = document.getElementById("final-risk");
    const riskLevelEl = document.getElementById("risk-level");
    const riskFill = document.getElementById("risk-fill");

    /* Lock UI during scan */
    btn.disabled = true;
    btn.textContent = "SCANNING…";

    /* Reset result state */
    resultCard.classList.remove("hidden");
    detailsCard.classList.add("hidden");

    decisionBadge.className = "badge scanning";
    decisionBadge.textContent = "SCANNING";

    finalRiskEl.textContent = "0.00";
    finalRiskEl.title =
        "Computed from URL structure, brand impersonation signals, and live webpage behavior.";

    riskLevelEl.textContent = "—";
    riskFill.style.width = "0%";
    riskFill.style.backgroundColor = "#ffffff";

    try {
        /* Send request to backend phishing detection API */
        const response = await fetch(
            "https://phishing-detection-backend-hzi0.onrender.com/predict",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text, url })
            }
        );

        /* Handle API errors */
        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        /* Parse backend response */
        const data = await response.json();

        /* Delay for smoother UI transition */
        setTimeout(() => {
            renderResult(data);

            /* Add scan to history */
            addToHistory({
                url,
                decision: data.decision,
                explanation: data.explanation,
                timestamp: new Date()
            });

            lastResult = data;

            /* Unlock UI */
            btn.disabled = false;
            btn.textContent = "ANALYZE THREAT";
        }, 600);

    } catch (error) {
        console.error(error);

        /* Display error state */
        decisionBadge.className = "badge phishing";
        decisionBadge.textContent = "ERROR";

        btn.disabled = false;
        btn.textContent = "ANALYZE THREAT";
    }
}

/* =========================================================
   ANIMATIONS
   Smooth number animation for risk score
========================================================= */
function animateNumber(el, to, duration = 700) {
    const start = 0;
    const startTime = performance.now();

    function tick(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const value = start + (to - start) * progress;
        el.textContent = value.toFixed(2);
        if (progress < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
}

/* =========================================================
   RENDER RESULT
   Displays phishing decision, risk score, and visuals
========================================================= */
function renderResult(data) {
    const decisionBadge = document.getElementById("decision-badge");
    const finalRiskEl = document.getElementById("final-risk");
    const riskLevelEl = document.getElementById("risk-level");
    const riskFill = document.getElementById("risk-fill");
    const detailsCard = document.getElementById("details-card");
    const resultCard = document.getElementById("result-card");

    const decision = data.decision;
    const explanation = data.explanation;

    /* Update badge */
    decisionBadge.className = "badge";
    decisionBadge.textContent = decision;
    decisionBadge.classList.add(
        decision === "PHISHING" ? "phishing" : "legitimate"
    );

    /* Animate numeric risk score */
    const riskScore = explanation.final_risk;
    animateNumber(finalRiskEl, riskScore);

    riskLevelEl.textContent = explanation.risk_level;

    /* Update risk bar */
    const riskPercent = Math.min(riskScore * 100, 100);
    requestAnimationFrame(() => {
        riskFill.style.width = riskPercent + "%";
    });

    /* Risk color thresholds */
    riskFill.style.backgroundColor =
        riskScore >= 0.75 ? "#ff3b3b" :
        riskScore >= 0.4 ? "#f9ab00" :
        "#00ff88";

    /* Show explainable analysis */
    detailsCard.classList.remove("hidden");
    renderExplainability(explanation);

    /* Scroll result into view */
    resultCard.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

/* =========================================================
   EXPLAINABILITY
   Renders model explanations for transparency
========================================================= */
function renderExplainability(explanation) {
    const urlBox = document.getElementById("explain-url");
    const brandBox = document.getElementById("explain-brand");
    const pageBox = document.getElementById("explain-page");
    const finalBox = document.getElementById("explain-final");

    urlBox.textContent = formatBlock(explanation.url_features);
    brandBox.textContent = formatBlock(explanation.brand_signals);
    pageBox.textContent = formatBlock(explanation.page_behavior);

    /* Final decision explanation */
    finalBox.textContent = formatBlock({
        risk_score: explanation.final_risk,
        risk_level: explanation.risk_level,
        decision_basis: explanation.decision_basis || "Aggregated ML + heuristic signals"
    });
}

/* Formats explanation objects into readable text */
function formatBlock(obj) {
    if (!obj) return "No data available.";
    if (typeof obj === "string") return obj;

    return Object.entries(obj)
        .map(([k, v]) => `• ${k.replace(/_/g, " ")}: ${v}`)
        .join("\n");
}

/* Enables collapsible explainability panels */
function setupExplainToggles() {
    document.querySelectorAll(".explain-group").forEach(group => {
        const btn = group.querySelector(".explain-toggle");
        btn.onclick = () => group.classList.toggle("open");
    });
}

/* =========================================================
   SCAN HISTORY
   Manages recent scan list
========================================================= */
function addToHistory(entry) {
    scanHistory.unshift(entry);
    if (scanHistory.length > MAX_HISTORY) scanHistory.pop();
    renderHistory();
}

/* Renders scan history list */
function renderHistory() {
    const list = document.getElementById("history-list");
    list.innerHTML = "";

    if (scanHistory.length === 0) {
        const li = document.createElement("li");
        li.className = "empty";
        li.textContent = "No scans yet";
        list.appendChild(li);
        return;
    }

    scanHistory.forEach((item, index) => {
        const li = document.createElement("li");

        const url = document.createElement("span");
        url.className = "url";
        url.textContent = item.url;

        const meta = document.createElement("div");
        meta.className = "meta";

        const tag = document.createElement("span");
        tag.className = "tag " + (item.decision === "PHISHING" ? "phishing" : "safe");
        tag.textContent = item.decision === "PHISHING" ? "PHISHING" : "SAFE";

        const time = document.createElement("span");
        time.className = "time";
        time.textContent = item.timestamp.toLocaleTimeString();

        meta.appendChild(tag);
        meta.appendChild(time);

        li.appendChild(url);
        li.appendChild(meta);

        /* Load previous scan when clicked */
        li.onclick = () => loadFromHistory(index);

        list.appendChild(li);
    });
}

/* Loads result from history without API call */
function loadFromHistory(index) {
    const item = scanHistory[index];
    document.getElementById("url").value = item.url;

    renderResult({
        decision: item.decision,
        explanation: item.explanation
    });
}

/* =========================================================
   HERO SLIDER
   Auto-rotating feature showcase
========================================================= */
let currentSlide = 0;
let sliderInterval = null;
const SLIDE_DURATION = 3200;

/* Initializes slider logic */
function initHeroSlider() {
    const slides = document.querySelectorAll(".slide");
    const dots = document.querySelectorAll(".dot");

    if (!slides.length) return;

    function showSlide(index) {
        currentSlide = index;
        slides.forEach((s, i) => s.classList.toggle("active", i === index));
        dots.forEach((d, i) => d.classList.toggle("active", i === index));
    }

    function startAutoSlide() {
        stopAutoSlide();
        sliderInterval = setInterval(() => {
            showSlide((currentSlide + 1) % slides.length);
        }, SLIDE_DURATION);
    }

    function stopAutoSlide() {
        if (sliderInterval) clearInterval(sliderInterval);
    }

    /* Dot hover navigation */
    dots.forEach((dot, index) => {
        dot.addEventListener("mouseenter", () => {
            showSlide(index);
            startAutoSlide();
        });
    });

    showSlide(0);
    startAutoSlide();
}

/* =========================================================
   PAGE INIT
   Runs after DOM is fully loaded
========================================================= */
document.addEventListener("DOMContentLoaded", () => {
    initHeroSlider();
    renderHistory();
    setupExplainToggles();

    /* Enter key triggers scan (except textarea) */
    document.addEventListener("keydown", e => {
        if (e.key === "Enter" && document.activeElement.id !== "text") {
            checkPhishing();
        }
    });

    /* Copy raw JSON result */
    const copyBtn = document.getElementById("copy-btn");
    if (copyBtn) {
        copyBtn.onclick = () => {
            if (!lastResult) return;
            navigator.clipboard.writeText(JSON.stringify(lastResult, null, 2));
        };
    }

    /* Export scan report as simple PDF */
    const pdfBtn = document.getElementById("pdf-btn");
    if (pdfBtn) {
        pdfBtn.onclick = () => {
            if (!lastResult) return;

            const text =
                `DEADLINK REPORT\n\n` +
                `URL: ${document.getElementById("url").value}\n` +
                `Decision: ${lastResult.decision}\n` +
                `Risk Score: ${lastResult.explanation.final_risk}\n` +
                `Risk Level: ${lastResult.explanation.risk_level}\n\n` +
                JSON.stringify(lastResult.explanation, null, 2);

            const blob = new Blob([text], { type: "application/pdf" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = "deadlink-report.pdf";
            a.click();
        };
    }
});
