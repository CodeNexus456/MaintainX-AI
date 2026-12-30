
/* ======================================
   MAINTAINX AI - SENSOR MONITORING
====================================== */

const MACHINE_KEY = "maintainx_machines";
const SENSOR_KEY = "maintainx_sensor_history";

const machineSelect = document.getElementById("machineSelect");
const refreshBtn = document.getElementById("refreshBtn");

let machines = JSON.parse(localStorage.getItem(MACHINE_KEY)) || [];

let sensorHistory =
    JSON.parse(localStorage.getItem(SENSOR_KEY)) || [];

let temperatureChart;
let performanceChart;

// Selected machine
let selectedMachineId = "";

// ======================================
// LOAD MACHINES
// ======================================

function loadMachines() {

    machineSelect.innerHTML = "";

    if (machines.length === 0) {
        machineSelect.add(new Option("No machines available", ""));
        return;
    }

    machines.forEach(machine => {

        const option = new Option(
            `${machine.name} (${machine.id})`,
            machine.id
        );

        machineSelect.add(option);
    });

    selectedMachineId = machines[0].id;
    machineSelect.value = selectedMachineId;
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
        airTemperature: randomValue(25, 45, 1),

        processTemperature: randomValue(110, 160, 1),

        rpm: randomValue(1200, 2200),

        torque: randomValue(20, 65, 1),

        toolWear: randomValue(0, 250),

        timestamp: new Date().toISOString()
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

    const status = getSensorStatus(type, value);

    valueElement.textContent = value;

    statusElement.textContent = status;

    statusElement.className =
        `sensor-badge ${status.toLowerCase()}`;
}

// ======================================
// DISPLAY SENSOR READINGS
// ======================================

function displaySensorData(data) {

    updateSensorCard(
        "airTemp",
        "airStatus",
        data.airTemperature,
        "air"
    );

    updateSensorCard(
        "processTemp",
        "processStatus",
        data.processTemperature,
        "process"
    );

    updateSensorCard(
        "rpm",
        "rpmStatus",
        data.rpm,
        "rpm"
    );

    updateSensorCard(
        "torque",
        "torqueStatus",
        data.torque,
        "torque"
    );

    updateSensorCard(
        "toolWear",
        "toolStatus",
        data.toolWear,
        "tool"
    );

    document.getElementById("lastUpdated").textContent =
        new Date(data.timestamp).toLocaleTimeString();
}

// ======================================
// SAVE SENSOR HISTORY
// ======================================

function saveSensorReading(data) {

    const machine = machines.find(
        item => item.id === selectedMachineId
    );

    if (!machine) return;

    sensorHistory.unshift({

        machineId: machine.id,
        machineName: machine.name,

        airTemperature: data.airTemperature,
        processTemperature: data.processTemperature,

        rpm: data.rpm,
        torque: data.torque,
        toolWear: data.toolWear,

        timestamp: data.timestamp
    });

    // Keep latest 100 readings
    sensorHistory = sensorHistory.slice(0, 100);

    localStorage.setItem(
        SENSOR_KEY,
        JSON.stringify(sensorHistory)
    );
}

// ======================================
// CREATE CHARTS
// ======================================

function createCharts() {

    const temperatureContext =
        document.getElementById("temperatureChart");

    const performanceContext =
        document.getElementById("performanceChart");

    temperatureChart = new Chart(temperatureContext, {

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
                legend: {
                    position: "bottom"
                }
            }
        }

    });

    performanceChart = new Chart(performanceContext, {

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
                legend: {
                    position: "bottom"
                }
            }
        }

    });

}

// ======================================
// UPDATE CHARTS
// ======================================

function updateCharts(data) {

    const time = new Date(
        data.timestamp
    ).toLocaleTimeString();

    temperatureChart.data.labels.push(time);

    temperatureChart.data.datasets[0].data.push(
        data.airTemperature
    );

    temperatureChart.data.datasets[1].data.push(
        data.processTemperature
    );

    performanceChart.data.labels.push(time);

    performanceChart.data.datasets[0].data.push(
        data.rpm
    );

    performanceChart.data.datasets[1].data.push(
        data.torque
    );

    // Show latest 15 readings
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
// SENSOR HISTORY TABLE
// ======================================

function displaySensorHistory() {

    const tableBody =
        document.getElementById("sensorHistoryBody");

    const emptyMessage =
        document.getElementById("noSensorData");

    tableBody.innerHTML = "";

    const filteredHistory = sensorHistory.filter(
        reading => reading.machineId === selectedMachineId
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
// GENERATE NEW READING
// ======================================

function generateReading() {

    if (!selectedMachineId) return;

    const data = generateSensorData();

    displaySensorData(data);

    saveSensorReading(data);

    updateCharts(data);

    displaySensorHistory();
}

// ======================================
// CHANGE MACHINE
// ======================================

machineSelect.addEventListener("change", function () {

    selectedMachineId = this.value;

    // Reset charts when machine changes
    temperatureChart.data.labels = [];
    performanceChart.data.labels = [];

    temperatureChart.data.datasets.forEach(
        dataset => dataset.data = []
    );

    performanceChart.data.datasets.forEach(
        dataset => dataset.data = []
    );

    temperatureChart.update();
    performanceChart.update();

    const existingReadings = sensorHistory
        .filter(reading => reading.machineId === selectedMachineId)
        .slice(0, 15)
        .reverse();

    existingReadings.forEach(reading => {

        updateCharts({
            ...reading,
            timestamp: reading.timestamp
        });

    });

    const latestReading = sensorHistory.find(
        reading => reading.machineId === selectedMachineId
    );

    if (latestReading) {
        displaySensorData(latestReading);
    }

    displaySensorHistory();

});

// ======================================
// REFRESH BUTTON
// ======================================

refreshBtn.addEventListener("click", generateReading);

// ======================================
// INITIALIZE
// ======================================

function initializeMonitoring() {

    loadMachines();

    createCharts();

    if (!selectedMachineId) {
        document.getElementById("lastUpdated").textContent =
            "No machine selected";
        return;
    }

    const previousReading = sensorHistory.find(
        reading => reading.machineId === selectedMachineId
    );

    if (previousReading) {
        displaySensorData(previousReading);
    }

    displaySensorHistory();

    // First reading
    generateReading();

    // New simulated reading every 5 seconds
    setInterval(generateReading, 5000);

}

initializeMonitoring();
