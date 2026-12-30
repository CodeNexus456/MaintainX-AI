
/* =====================================
   MAINTAINX AI - PREDICTION MODULE
   Prototype rule-based risk calculation
===================================== */

const MACHINE_KEY = "maintainx_machines";
const HISTORY_KEY = "maintainx_prediction_history";

const predictionForm = document.getElementById("predictionForm");
const machineSelect = document.getElementById("predictionMachine");

const resultPlaceholder = document.getElementById("resultPlaceholder");
const predictionResult = document.getElementById("predictionResult");

let predictionHistory =
    JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];

// Load machines from Phase 3
function loadMachineOptions() {

    const machines =
        JSON.parse(localStorage.getItem(MACHINE_KEY)) || [];

    machineSelect.innerHTML = '<option value="">Choose a machine</option>';

    machines.forEach(machine => {

        const option = document.createElement("option");

        option.value = machine.id;
        option.textContent = `${machine.name} (${machine.id})`;

        machineSelect.appendChild(option);
    });
}

// Calculate a temporary risk score.
// This is a demo heuristic, NOT a trained ML model.
function calculateRiskScore(data) {

    let score = 0;

    // Air temperature contribution
    if (data.airTemperature > 40) score += 20;
    else if (data.airTemperature > 30) score += 10;

    // Process temperature contribution
    if (data.processTemperature > 70) score += 20;
    else if (data.processTemperature > 50) score += 10;

    // RPM contribution
    if (data.rpm > 2500) score += 20;
    else if (data.rpm > 1800) score += 10;

    // Torque contribution
    if (data.torque > 70) score += 20;
    else if (data.torque > 50) score += 10;

    // Tool wear contribution
    if (data.toolWear > 250) score += 20;
    else if (data.toolWear > 150) score += 10;

    return Math.min(score, 100);
}

// Convert score to risk level
function getRiskLevel(score) {

    if (score >= 60) {
        return "Critical";
    }

    if (score >= 30) {
        return "At Risk";
    }

    return "Healthy";
}

// Risk description
function getRiskDescription(level) {

    if (level === "Critical") {
        return "High warning: inspect this machine and check its sensor readings.";
    }

    if (level === "At Risk") {
        return "Warning: monitor this machine and consider preventive inspection.";
    }

    return "The entered readings are within the prototype's lower-risk ranges.";
}

// Display prediction result
function displayResult(machine, data, score, level) {

    resultPlaceholder.hidden = true;
    predictionResult.hidden = false;

    document.getElementById("resultMachineName").textContent =
        `${machine.name} (${machine.id})`;

    document.getElementById("riskScore").textContent = `${score}%`;

    const circle = document.getElementById("riskScoreCircle");

    circle.className = "risk-score-circle " +
        level.toLowerCase().replace(" ", "-");

    const badge = document.getElementById("riskLevel");

    badge.textContent = level;
    badge.className = "risk-level-badge " +
        level.toLowerCase().replace(" ", "-");

    document.getElementById("riskDescription").textContent =
        getRiskDescription(level);

    document.getElementById("resultAir").textContent =
        `${data.airTemperature} °C`;

    document.getElementById("resultProcess").textContent =
        `${data.processTemperature} °C`;

    document.getElementById("resultRpm").textContent =
        `${data.rpm} RPM`;

    document.getElementById("resultTorque").textContent =
        `${data.torque} Nm`;

    document.getElementById("resultWear").textContent =
        `${data.toolWear} min`;
}

// Save history
function savePrediction(record) {

    predictionHistory.unshift(record);

    // Keep only latest 50 records
    predictionHistory = predictionHistory.slice(0, 50);

    localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(predictionHistory)
    );

    displayHistory();
    updatePredictionStats();
}

// Handle prediction form
predictionForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const machineId = machineSelect.value;

    const machines =
        JSON.parse(localStorage.getItem(MACHINE_KEY)) || [];

    const machine = machines.find(
        item => item.id === machineId
    );

    if (!machine) {
        alert("Please select a valid machine.");
        return;
    }

    const data = {
        airTemperature: Number(document.getElementById("airTemperature").value),
        processTemperature: Number(document.getElementById("processTemperature").value),
        rpm: Number(document.getElementById("rpm").value),
        torque: Number(document.getElementById("torque").value),
        toolWear: Number(document.getElementById("toolWear").value)
    };

    if (Object.values(data).some(value => !Number.isFinite(value) || value < 0)) {
        alert("Please enter valid non-negative sensor readings.");
        return;
    }

    const score = calculateRiskScore(data);
    const level = getRiskLevel(score);

    displayResult(machine, data, score, level);

    const record = {
        id: Date.now(),
        machineId: machine.id,
        machineName: machine.name,
        score,
        level,
        date: new Date().toLocaleString()
    };

    savePrediction(record);
});

// Display prediction history
function displayHistory() {

    const tbody = document.getElementById("predictionHistoryBody");
    const emptyMessage = document.getElementById("historyEmptyMessage");

    tbody.innerHTML = "";

    emptyMessage.hidden = predictionHistory.length !== 0;

    predictionHistory.forEach(record => {

        const row = document.createElement("tr");

        const machineCell = document.createElement("td");
        machineCell.textContent = `${record.machineName} (${record.machineId})`;

        const scoreCell = document.createElement("td");
        scoreCell.textContent = `${record.score}%`;

        const levelCell = document.createElement("td");
        const badge = document.createElement("span");

        badge.className =
            `status-badge ${record.level.toLowerCase().replace(" ", "-")}`;

        badge.textContent = record.level;
        levelCell.appendChild(badge);

        const dateCell = document.createElement("td");
        dateCell.textContent = record.date;

        const actionCell = document.createElement("td");
        const deleteButton = document.createElement("button");

        deleteButton.className = "action-btn delete-btn";
        deleteButton.innerHTML = '<i class="fa-solid fa-trash"></i>';
        deleteButton.title = "Delete prediction";

        deleteButton.addEventListener("click", () => {
            deletePrediction(record.id);
        });

        actionCell.appendChild(deleteButton);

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

// Delete individual prediction
function deletePrediction(id) {

    predictionHistory = predictionHistory.filter(
        record => record.id !== id
    );

    localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(predictionHistory)
    );

    displayHistory();
    updatePredictionStats();
}

// Clear complete history
document.getElementById("clearHistoryBtn")
    .addEventListener("click", function() {

        if (predictionHistory.length === 0) {
            alert("Prediction history is already empty.");
            return;
        }

        if (!confirm("Delete all prediction history?")) {
            return;
        }

        predictionHistory = [];

        localStorage.removeItem(HISTORY_KEY);

        displayHistory();
        updatePredictionStats();

        predictionResult.hidden = true;
        resultPlaceholder.hidden = false;
    });

// Update statistics
function updatePredictionStats() {

    const total = predictionHistory.length;

    const healthy = predictionHistory.filter(
        item => item.level === "Healthy"
    ).length;

    const risk = predictionHistory.filter(
        item => item.level === "At Risk"
    ).length;

    const critical = predictionHistory.filter(
        item => item.level === "Critical"
    ).length;

    document.getElementById("totalPredictions").textContent = total;
    document.getElementById("healthyPredictions").textContent = healthy;
    document.getElementById("riskPredictions").textContent = risk;
    document.getElementById("criticalPredictions").textContent = critical;
}

// Initial page setup
loadMachineOptions();
displayHistory();
updatePredictionStats();
