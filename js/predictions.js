

const PREDICTION_API_URL =
    `${window.API_BASE_URL}/predictions`;

const MACHINES_API_URL =
    `${window.API_BASE_URL}/machines`;

const predictionForm = document.getElementById("predictionForm");
const machineSelect = document.getElementById("predictionMachine");

const resultPlaceholder = document.getElementById("resultPlaceholder");
const predictionResult = document.getElementById("predictionResult");

const clearHistoryBtn = document.getElementById("clearHistoryBtn");

let predictionHistory = [];

// API request
async function predictionRequest(url, options = {}) {

    const response = await fetch(url, {
        ...options,
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "API request failed");
    }

    return result;
}

// Load machines from PostgreSQL through backend
async function loadMachineOptions() {

    try {

        const result = await predictionRequest(
            MACHINES_API_URL
        );

        const machines = result.machines || [];

        machineSelect.innerHTML =
            '<option value="">Choose a machine</option>';

        machines.forEach(machine => {

            const option = document.createElement("option");

            option.value = machine.id;

            option.textContent =
                `${machine.name} (${machine.id})`;

            machineSelect.appendChild(option);
        });

        console.log("Prediction machines loaded:", machines);

    } catch (error) {

        console.error("Machine loading error:", error.message);

        alert("Unable to load machines. Please login again.");
    }
}

// Convert failure score to UI risk level
function getDisplayRiskLevel(level, score) {

    const failureScore = Number(score);

    if (Number.isFinite(failureScore)) {

        if (failureScore >= 60) {
            return "Critical";
        }

        if (failureScore >= 30) {
            return "At Risk";
        }

        return "Healthy";
    }

    // Fallback for records without a valid score
    const normalizedLevel = String(level).toLowerCase();

    if (
        normalizedLevel === "high" ||
        normalizedLevel === "critical"
    ) {
        return "Critical";
    }

    if (
        normalizedLevel === "medium" ||
        normalizedLevel === "at risk"
    ) {
        return "At Risk";
    }

    return "Healthy";
}

// Risk description
function getRiskDescription(level) {

    if (level === "Critical") {
        return "High failure risk detected by the prototype model. Inspect this machine.";
    }

    if (level === "At Risk") {
        return "Elevated failure risk detected by the prototype model. Monitor this machine.";
    }

    return "Low failure risk according to the prototype model.";
}

// Display actual ML prediction
function displayResult(machine, data, prediction) {

    resultPlaceholder.hidden = true;
    predictionResult.hidden = false;

    const score = Number(prediction.failure_score);

    const level = getDisplayRiskLevel(
        prediction.risk_level,
        score
    );

    document.getElementById("resultMachineName").textContent =
        `${machine.name} (${machine.id})`;

    document.getElementById("riskScore").textContent =
        `${score.toFixed(2)}%`;

    const circle =
        document.getElementById("riskScoreCircle");

    circle.className =
        "risk-score-circle " +
        level.toLowerCase().replace(" ", "-");

    const badge =
        document.getElementById("riskLevel");

    badge.textContent = level;

    badge.className =
        "risk-level-badge " +
        level.toLowerCase().replace(" ", "-");

    document.getElementById("riskDescription").textContent =
        getRiskDescription(level);

    document.getElementById("resultAir").textContent =
        `${data.air_temperature} °C`;

    document.getElementById("resultProcess").textContent =
        `${data.process_temperature} °C`;

    document.getElementById("resultRpm").textContent =
        `${data.rpm} RPM`;

    document.getElementById("resultTorque").textContent =
        `${data.torque} Nm`;

    document.getElementById("resultWear").textContent =
        `${data.tool_wear} min`;
}

// Generate actual ML prediction
predictionForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const machineId = machineSelect.value;

    if (!machineId) {
        alert("Please select a machine.");
        return;
    }

    const data = {
        air_temperature: Number(
            document.getElementById("airTemperature").value
        ),

        process_temperature: Number(
            document.getElementById("processTemperature").value
        ),

        rpm: Number(
            document.getElementById("rpm").value
        ),

        torque: Number(
            document.getElementById("torque").value
        ),

        tool_wear: Number(
            document.getElementById("toolWear").value
        )
    };

    if (
        Object.values(data).some(
            value => !Number.isFinite(value) || value < 0
        )
    ) {
        alert("Please enter valid non-negative sensor readings.");
        return;
    }

    const submitButton =
        predictionForm.querySelector('[type="submit"]');

    const originalText = submitButton
        ? submitButton.textContent
        : "";

    try {

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Analyzing...";
        }

        const result = await predictionRequest(
            PREDICTION_API_URL,
            {
                method: "POST",
                body: JSON.stringify({
                    machine_id: Number(machineId),
                    ...data
                })
            }
        );

        const machine = result.machine;
        const prediction = result.prediction;

        displayResult(machine, data, prediction);

        await loadPredictionHistory();

        console.log("Real ML Prediction:", result);

    } catch (error) {

        console.error("Prediction error:", error.message);

        alert(error.message || "Unable to generate prediction.");

    } finally {

        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = originalText;
        }
    }
});

// Load prediction history from PostgreSQL
async function loadPredictionHistory() {

    try {

        const result = await predictionRequest(
            PREDICTION_API_URL + "/history"
        );

        predictionHistory = result.predictions || [];

        displayHistory();
        updatePredictionStats();

    } catch (error) {

        console.error(
            "Prediction history error:",
            error.message
        );
    }
}

// Display history
function displayHistory() {

    const tbody =
        document.getElementById("predictionHistoryBody");

    const emptyMessage =
        document.getElementById("historyEmptyMessage");

    tbody.innerHTML = "";

    emptyMessage.hidden =
        predictionHistory.length !== 0;

    predictionHistory.forEach(record => {

        const row = document.createElement("tr");

        const level = getDisplayRiskLevel(
            record.risk_level,
            record.failure_score
        );

        const machineCell = document.createElement("td");

        machineCell.textContent =
            `${record.machine_name} (${record.machine_id})`;

        const scoreCell = document.createElement("td");

        scoreCell.textContent =
            `${Number(record.failure_score).toFixed(2)}%`;

        const levelCell = document.createElement("td");

        const badge = document.createElement("span");

        badge.className =
            `status-badge ${level.toLowerCase().replace(" ", "-")}`;

        badge.textContent = level;

        levelCell.appendChild(badge);

        const dateCell = document.createElement("td");

        dateCell.textContent =
            new Date(record.created_at).toLocaleString();

        const actionCell = document.createElement("td");

        actionCell.textContent = "Saved";

        row.append(
            machineCell,
            scoreCell,
            levelCell,
            dateCell,
            actionCell
        );

        tbody.appendChild(row);
    });
}

// Update prediction statistics
function updatePredictionStats() {

    const total = predictionHistory.length;

    const healthy = predictionHistory.filter(
        item =>
            getDisplayRiskLevel(
                item.risk_level,
                item.failure_score
            ) === "Healthy"
    ).length;

    const atRisk = predictionHistory.filter(
        item =>
            getDisplayRiskLevel(
                item.risk_level,
                item.failure_score
            ) === "At Risk"
    ).length;

    const critical = predictionHistory.filter(
        item =>
            getDisplayRiskLevel(
                item.risk_level,
                item.failure_score
            ) === "Critical"
    ).length;

    document.getElementById("totalPredictions").textContent =
        total;

    document.getElementById("healthyPredictions").textContent =
        healthy;

    document.getElementById("riskPredictions").textContent =
        atRisk;

    document.getElementById("criticalPredictions").textContent =
        critical;
}

// Clear history is temporarily disabled.
// Database history should not be deleted from the browser.
if (clearHistoryBtn) {

    clearHistoryBtn.disabled = true;

    clearHistoryBtn.title =
        "Database history is protected from browser-side deletion.";
}

// Initial setup
loadMachineOptions();
loadPredictionHistory();
