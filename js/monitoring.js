
/* ======================================
   MAINTAINX AI - SENSOR MONITORING
   Backend + PostgreSQL Integration
====================================== */

const MONITORING_API_BASE_URL = window.API_BASE_URL;

const machineSelect = document.getElementById("machineSelect");
const refreshBtn = document.getElementById("refreshBtn");

// AI Prediction Elements
const analyzeMachineBtn = document.getElementById("analyzeMachineBtn");
const monitoringPredictionPlaceholder = document.getElementById("monitoringPredictionPlaceholder");
const monitoringPredictionResult = document.getElementById("monitoringPredictionResult");

const monitoringResultMachine = document.getElementById("monitoringResultMachine");
const monitoringRiskDescription = document.getElementById("monitoringRiskDescription");
const monitoringRiskLevel = document.getElementById("monitoringRiskLevel");
const monitoringFailureScore = document.getElementById("monitoringFailureScore");
const monitoringModelVersion = document.getElementById("monitoringModelVersion");

let machines = [];
let sensorHistory = [];

let temperatureChart;
let performanceChart;

let selectedMachineId = "";
let monitoringInterval = null;
let isGenerating = false;

// ======================================
// API REQUEST
// ======================================

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${MONITORING_API_BASE_URL}${endpoint}`, {
        ...options,
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
        throw new Error(data.message || "API request failed");
    }

    return data;
}

// ======================================
// CONVERT DATABASE READING
// ======================================

function formatReading(reading) {
    return {
        machineId: String(reading.machine_id),
        machineName: reading.machine_name ||
            machines.find(m => String(m.id) === String(reading.machine_id))?.name ||
            "Unknown Machine",

        airTemperature: Number(reading.air_temperature),
        processTemperature: Number(reading.process_temperature),
        rpm: Number(reading.rpm),
        torque: Number(reading.torque),
        toolWear: Number(reading.tool_wear),

        timestamp: reading.created_at
    };
}

// ======================================
// LOAD MACHINES FROM BACKEND
// ======================================

async function loadMachines() {
    try {
        const data = await apiRequest("/machines");

        machines = data.machines || [];

        machineSelect.innerHTML = "";

        if (machines.length === 0) {
            machineSelect.add(new Option("No machines available", ""));
            selectedMachineId = "";
            return;
        }

        machineSelect.add(new Option("All Machines", "all"));

        machines.forEach(machine => {
            machineSelect.add(
                new Option(`${machine.name} (${machine.id})`, machine.id)
            );
        });

        selectedMachineId = "all";
        machineSelect.value = "all";

    } catch (error) {
        console.error("Load machines error:", error);
        machineSelect.innerHTML = "";
        machineSelect.add(new Option("Unable to load machines", ""));
        throw error;
    }
}

// ======================================
// GENERATE SIMULATED SENSOR DATA
// ======================================

function randomValue(min, max, decimals = 0) {
    const value = Math.random() * (max - min) + min;
    return Number(value.toFixed(decimals));
}

function generateSensorData() {
    return {
        air_temperature: randomValue(25, 30, 2),
        process_temperature: randomValue(35, 40, 2),
        rpm: randomValue(1400, 2200),
        torque: randomValue(20, 65, 1),
        tool_wear: randomValue(0, 250)
    };
}

// ======================================
// SENSOR STATUS RULES
// ======================================

function getSensorStatus(type, value) {
    switch (type) {
        case "air":
            if (value >= 40) return "Critical";
            if (value >= 35) return "Warning";
            return "Normal";

        case "process":
            if (value >= 155) return "Critical";
            if (value >= 145) return "Warning";
            return "Normal";

        case "rpm":
            if (value < 1300 || value > 2100) return "Critical";
            if (value < 1400 || value > 2000) return "Warning";
            return "Normal";

        case "torque":
            if (value >= 60) return "Critical";
            if (value >= 50) return "Warning";
            return "Normal";

        case "tool":
            if (value >= 200) return "Critical";
            if (value >= 150) return "Warning";
            return "Normal";

        default:
            return "Normal";
    }
}

// ======================================
// UPDATE SENSOR CARD
// ======================================

function updateSensorCard(valueId, statusId, value, type) {
    const valueElement = document.getElementById(valueId);
    const statusElement = document.getElementById(statusId);

    if (!valueElement || !statusElement) return;

    const status = getSensorStatus(type, value);

    valueElement.textContent = value;
    statusElement.textContent = status;
    statusElement.className = `sensor-badge ${status.toLowerCase()}`;
}

// ======================================
// DISPLAY SENSOR DATA
// ======================================

function displaySensorData(data) {
    updateSensorCard("airTemp", "airStatus", data.airTemperature, "air");
    updateSensorCard("processTemp", "processStatus", data.processTemperature, "process");
    updateSensorCard("rpm", "rpmStatus", data.rpm, "rpm");
    updateSensorCard("torque", "torqueStatus", data.torque, "torque");
    updateSensorCard("toolWear", "toolStatus", data.toolWear, "tool");

    document.getElementById("lastUpdated").textContent =
        new Date(data.timestamp).toLocaleTimeString();
}

// ======================================
// CREATE CHARTS
// ======================================

function createCharts() {
    temperatureChart = new Chart(
        document.getElementById("temperatureChart"),
        {
            type: "line",
            data: {
                labels: [],
                datasets: [
                    {
                        label: "Air Temperature (°C)",
                        data: [],
                        borderColor: "#2563eb",
                        backgroundColor: "rgba(37,99,235,0.1)",
                        tension: 0.4
                    },
                    {
                        label: "Process Temperature (°C)",
                        data: [],
                        borderColor: "#f97316",
                        backgroundColor: "rgba(249,115,22,0.1)",
                        tension: 0.4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: "bottom" }
                }
            }
        }
    );

    performanceChart = new Chart(
        document.getElementById("performanceChart"),
        {
            type: "line",
            data: {
                labels: [],
                datasets: [
                    {
                        label: "RPM",
                        data: [],
                        borderColor: "#16a34a",
                        tension: 0.4
                    },
                    {
                        label: "Torque (Nm)",
                        data: [],
                        borderColor: "#9333ea",
                        tension: 0.4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: "bottom" }
                }
            }
        }
    );
}

// ======================================
// RESET CHARTS
// ======================================

function resetCharts() {
    [temperatureChart, performanceChart].forEach(chart => {
        chart.data.labels = [];

        chart.data.datasets.forEach(dataset => {
            dataset.data = [];
        });

        chart.update();
    });
}

// ======================================
// UPDATE CHARTS
// ======================================

function updateCharts(data) {
    const time = new Date(data.timestamp).toLocaleTimeString();

    temperatureChart.data.labels.push(time);
    temperatureChart.data.datasets[0].data.push(data.airTemperature);
    temperatureChart.data.datasets[1].data.push(data.processTemperature);

    performanceChart.data.labels.push(time);
    performanceChart.data.datasets[0].data.push(data.rpm);
    performanceChart.data.datasets[1].data.push(data.torque);

    [temperatureChart, performanceChart].forEach(chart => {
        if (chart.data.labels.length > 15) {
            chart.data.labels.shift();

            chart.data.datasets.forEach(dataset => {
                dataset.data.shift();
            });
        }

        chart.update();
    });
}

// ======================================
// LOAD SENSOR HISTORY FROM DATABASE
// ======================================

async function loadSensorHistory() {
    if (!selectedMachineId) return;

    try {
        const endpoint = selectedMachineId === "all"
            ? "/sensors"
            : `/sensors?machine_id=${encodeURIComponent(selectedMachineId)}`;

        const data = await apiRequest(endpoint);

        sensorHistory = (data.readings || []).map(formatReading);

        displaySensorHistory();

        resetCharts();

        sensorHistory
            .slice(0, 15)
            .reverse()
            .forEach(reading => updateCharts(reading));

        if (sensorHistory.length > 0) {
            displaySensorData(sensorHistory[0]);
        } else {
            document.getElementById("lastUpdated").textContent =
                "No sensor readings yet";
        }

    } catch (error) {
        console.error("Load sensor history error:", error);
    }
}

// ======================================
// DISPLAY SENSOR HISTORY
// ======================================

function displaySensorHistory() {
    const tableBody = document.getElementById("sensorHistoryBody");
    const emptyMessage = document.getElementById("noSensorData");

    tableBody.innerHTML = "";

    const filteredHistory = selectedMachineId === "all"
        ? sensorHistory
        : sensorHistory.filter(
            reading => String(reading.machineId) === String(selectedMachineId)
        );

    emptyMessage.hidden = filteredHistory.length !== 0;

    filteredHistory.slice(0, 15).forEach(reading => {
        const row = document.createElement("tr");

        const values = [
            new Date(reading.timestamp).toLocaleTimeString(),
            reading.machineName,
            `${reading.airTemperature} °C`,
            `${reading.processTemperature} °C`,
            reading.rpm,
            `${reading.torque} Nm`,
            `${reading.toolWear} min`
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        tableBody.appendChild(row);
    });
}

// ======================================
// SAVE READING TO DATABASE
// ======================================

async function saveSensorReading(data, machineId) {
    const result = await apiRequest("/sensors", {
        method: "POST",
        body: JSON.stringify({
            machine_id: Number(machineId),
            ...data
        })
    });

    return formatReading(result.reading);
}


// ======================================
// AI MACHINE PREDICTION
// ======================================

async function analyzeMachine() {

    if (!selectedMachineId || selectedMachineId === "all") {
        alert("Please select a specific machine first.");
        return;
    }

    const latestReading = sensorHistory.find(
        reading => String(reading.machineId) === String(selectedMachineId)
    );

    if (!latestReading) {
        alert("No sensor reading available. Please refresh first.");
        return;
    }

    analyzeMachineBtn.disabled = true;
    analyzeMachineBtn.innerHTML =
        '<i class="fa-solid fa-spinner fa-spin"></i> Analyzing...';

    monitoringPredictionPlaceholder.hidden = false;
    monitoringPredictionPlaceholder.textContent =
        "AI model is analyzing sensor readings...";

    monitoringPredictionResult.hidden = true;

    try {

        const payload = {
            machine_id: Number(selectedMachineId),
            air_temperature: latestReading.airTemperature,
            process_temperature: latestReading.processTemperature,
            rpm: latestReading.rpm,
            torque: latestReading.torque,
            tool_wear: latestReading.toolWear
        };

        const result = await apiRequest("/predictions", {
            method: "POST",
            body: JSON.stringify(payload)
        });

        const prediction = result.prediction;

        if (!prediction) {
            throw new Error("Prediction data not received.");
        }

        const failureScore = Number(prediction.failure_score);

        if (!Number.isFinite(failureScore)) {
            throw new Error("Invalid failure score received.");
        }

        let riskLevel;
        let description;

        if (failureScore >= 60) {
            riskLevel = "Critical";
            description =
                "High failure risk detected by the prototype model. Inspect this machine.";
        } else if (failureScore >= 30) {
            riskLevel = "At Risk";
            description =
                "Elevated failure risk detected by the prototype model. Monitor this machine.";
        } else {
            riskLevel = "Healthy";
            description =
                "Low failure risk according to the prototype model.";
        }

        const machineName =
            result.machine?.name || latestReading.machineName;

        monitoringResultMachine.textContent = machineName;
        monitoringRiskDescription.textContent = description;
        monitoringRiskLevel.textContent = riskLevel;
        monitoringFailureScore.textContent =
            `${failureScore.toFixed(2)}%`;

        monitoringModelVersion.textContent =
            prediction.model_version || "1.0.0";

        monitoringRiskLevel.className =
            "sensor-badge " + riskLevel.toLowerCase().replace(" ", "-");

        monitoringPredictionPlaceholder.hidden = true;
        monitoringPredictionResult.hidden = false;

        console.log("Monitoring prediction successful:", result);

        // Refresh saved sensor history after prediction
        await loadSensorHistory();

    } catch (error) {

        console.error("Monitoring prediction error:", error);

        monitoringPredictionPlaceholder.hidden = false;
        monitoringPredictionPlaceholder.textContent =
            error.message || "Unable to generate prediction.";

        monitoringPredictionResult.hidden = true;

    } finally {

        analyzeMachineBtn.disabled = false;
        analyzeMachineBtn.innerHTML =
            '<i class="fa-solid fa-magnifying-glass-chart"></i> Analyze Machine';

    }
}

// Analyze button click
analyzeMachineBtn.addEventListener("click", analyzeMachine);


// ======================================
// GENERATE NEW READING
// ======================================

async function generateReading() {
    if (!selectedMachineId || isGenerating) return;

    isGenerating = true;
    refreshBtn.disabled = true;

    try {
        const machinesToMonitor = selectedMachineId === "all"
            ? machines
            : machines.filter(
                machine => String(machine.id) === String(selectedMachineId)
            );

        for (const machine of machinesToMonitor) {
            const sensorData = generateSensorData();

            const savedReading = await saveSensorReading(
                sensorData,
                machine.id
            );

            sensorHistory.unshift(savedReading);
        }

        sensorHistory = sensorHistory.slice(0, 100);

        const latestReading = sensorHistory[0];

        if (latestReading) {
            displaySensorData(latestReading);
        }

        displaySensorHistory();

        resetCharts();

        sensorHistory
            .slice(0, 15)
            .reverse()
            .forEach(reading => updateCharts(reading));

        console.log("Sensor readings saved for all selected machines");

    } catch (error) {
        console.error("Generate sensor reading error:", error);

        document.getElementById("lastUpdated").textContent =
            "Unable to save reading";

    } finally {
        isGenerating = false;
        refreshBtn.disabled = false;
    }
}

// ======================================
// CHANGE MACHINE
// ======================================

// ======================================
// RESET PREDICTION RESULT
// ======================================

function resetMonitoringPrediction() {

    monitoringPredictionResult.hidden = true;
    monitoringPredictionPlaceholder.hidden = false;

    monitoringPredictionPlaceholder.textContent =
        selectedMachineId === "all"
            ? "Select one specific machine to analyze its health."
            : "Generate sensor readings and click Analyze Machine.";

    monitoringRiskLevel.textContent = "Healthy";
    monitoringFailureScore.textContent = "0.00%";
    monitoringModelVersion.textContent = "--";

}

// ======================================
// CHANGE MACHINE
// ======================================

machineSelect.addEventListener("change", async function () {

    selectedMachineId = this.value;

    resetMonitoringPrediction();

    resetCharts();

    await loadSensorHistory();

});
// ======================================
// REFRESH BUTTON
// ======================================

refreshBtn.addEventListener("click", generateReading);

// ======================================
// INITIALIZE MONITORING
// ======================================

async function initializeMonitoring() {
    try {
        await loadMachines();

        createCharts();

        if (!selectedMachineId) {
            document.getElementById("lastUpdated").textContent =
                "No machine selected";
            return;
        }

        await loadSensorHistory();

        await generateReading();

        if (monitoringInterval) {
            clearInterval(monitoringInterval);
        }

        monitoringInterval = setInterval(generateReading, 5000);

        console.log("Live Monitoring connected to backend");

    } catch (error) {
        console.error("Monitoring initialization error:", error);
        document.getElementById("lastUpdated").textContent =
            "Backend connection failed";
    }
}

initializeMonitoring();
