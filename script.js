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

    const resultCard = document.getElementById("result-card");
    const detailsCard = document.getElementById("details-card");
    const decisionBadge = document.getElementById("decision-badge");
    const finalRiskEl = document.getElementById("final-risk");
    const riskLevelEl = document.getElementById("risk-level");
    const riskFill = document.getElementById("risk-fill");
    const explanationEl = document.getElementById("explanation");

    // Reset + scanning state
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
        setTimeout(() => renderResult(data), 600);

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

    decisionBadge.className = "badge";
    decisionBadge.textContent = decision;

    decisionBadge.classList.add(
        decision === "PHISHING" ? "phishing" : "legitimate"
    );

    const riskScore = explanation.final_risk;
    finalRiskEl.textContent = riskScore.toFixed(2);
    riskLevelEl.textContent = explanation.risk_level;

    const riskPercent = Math.min(riskScore * 100, 100);
    riskFill.style.width = riskPercent + "%";

    riskFill.style.backgroundColor =
        riskScore >= 0.75 ? "#ff3b3b" :
        riskScore >= 0.4 ? "#f9ab00" :
        "#00ff88";

    detailsCard.classList.remove("hidden");
    explanationEl.textContent = JSON.stringify(explanation, null, 2);
}

/* =========================================================
   HERO SLIDER (AUTO + HOVER + SWIPE)
========================================================= */

let currentSlide = 0;
let sliderInterval = null;
const SLIDE_DURATION = 3000;

function initHeroSlider() {
    const slides = document.querySelectorAll(".slide");
    const dots = document.querySelectorAll(".dot");
    const slider = document.querySelector(".hero-slider");

    const images = [
        "Components/slide1.png",
        "Components/slide2.png",
        "Components/slide3.png"
    ];

    if (!slides.length) return;

    // Apply background images + overlay
    slides.forEach((slide, i) => {
        slide.style.backgroundImage = `url('${images[i]}')`;
        slide.innerHTML = `<div class="slide-overlay">${slide.innerHTML}</div>`;
    });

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
        if (sliderInterval) {
            clearInterval(sliderInterval);
            sliderInterval = null;
        }
    }

    /* -------- Dot hover (desktop) -------- */
    dots.forEach((dot, index) => {
        dot.addEventListener("mouseenter", () => {
            showSlide(index);
            startAutoSlide();
        });
    });

    /* -------- Swipe support (mobile) -------- */
    let startX = 0;
    let endX = 0;
    const SWIPE_THRESHOLD = 50;

    slider.addEventListener("touchstart", e => {
        startX = e.touches[0].clientX;
    });

    slider.addEventListener("touchmove", e => {
        endX = e.touches[0].clientX;
    });

    slider.addEventListener("touchend", () => {
        const diff = startX - endX;
        if (Math.abs(diff) > SWIPE_THRESHOLD) {
            showSlide(
                diff > 0
                    ? (currentSlide + 1) % slides.length
                    : (currentSlide - 1 + slides.length) % slides.length
            );
            startAutoSlide();
        }
        startX = endX = 0;
    });

    // Init
    showSlide(0);
    startAutoSlide();
}

/* =========================================================
   PAGE INIT
========================================================= */
document.addEventListener("DOMContentLoaded", () => {
    initHeroSlider();
});
