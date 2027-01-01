
/* =====================================
   MAINTAINX AI - MAINTENANCE MANAGEMENT
===================================== */

const MAINTENANCE_KEY = "maintainx_maintenance";
const MACHINE_KEY = "maintainx_machines";
let maintenanceMachines = [];

// Demo records
const defaultMaintenance = [
    {
        id: "MNT-001",
        machineId: "MX-001",
        machineName: "CNC Machine 01",
        problem: "Unusual vibration detected.",
        action: "Bearing inspection required.",
        technician: "Rahul Sharma",
        date: "2026-12-28",
        status: "Pending"
    },
    {
        id: "MNT-002",
        machineId: "MX-002",
        machineName: "Hydraulic Press 02",
        problem: "Hydraulic pressure fluctuation.",
        action: "Hydraulic system checked.",
        technician: "Amit Verma",
        date: "2026-12-25",
        status: "In Progress"
    },
    {
        id: "MNT-003",
        machineId: "MX-004",
        machineName: "Lathe Machine 04",
        problem: "Regular maintenance.",
        action: "Cleaning and lubrication completed.",
        technician: "Rohit Kumar",
        date: "2026-12-20",
        status: "Completed"
    }
];

// Load saved records
let maintenanceRecords =
    JSON.parse(localStorage.getItem(MAINTENANCE_KEY));

if (!maintenanceRecords) {
    maintenanceRecords = defaultMaintenance;
    saveMaintenance();
}

// HTML elements
const maintenanceForm =
    document.getElementById("maintenanceForm");

const maintenanceModal =
    document.getElementById("maintenanceModal");

const maintenanceMachine =
    document.getElementById("maintenanceMachine");

const searchMaintenance =
    document.getElementById("searchMaintenance");

const maintenanceStatusFilter =
    document.getElementById("maintenanceStatusFilter");

// Save records
function saveMaintenance() {

    localStorage.setItem(
        MAINTENANCE_KEY,
        JSON.stringify(maintenanceRecords)
    );
}

// Generate ID
function generateMaintenanceId() {

    const maxId = maintenanceRecords.reduce((max, record) => {

        const number = Number(record.id.split("-")[1]) || 0;

        return Math.max(max, number);

    }, 0);

    return `MNT-${String(maxId + 1).padStart(3, "0")}`;
}

// Load machines from backend API
async function loadMaintenanceMachines() {

    maintenanceMachine.innerHTML =
        '<option value="">Loading machines...</option>';

    try {
        const data = await apiRequest("/machines");
        const machines = data.machines || [];
        maintenanceMachines = machines;

        maintenanceMachine.innerHTML =
            '<option value="">Choose machine</option>';

        machines.forEach(machine => {
            const option = document.createElement("option");

            option.value = machine.id;
            option.textContent =
                `${machine.name} (${machine.id})`;

            maintenanceMachine.appendChild(option);
        });

        if (machines.length === 0) {
            maintenanceMachine.innerHTML =
                '<option value="">No machines available</option>';
        }

    } catch (error) {
        console.error("Load maintenance machines error:", error);

        maintenanceMachine.innerHTML =
            '<option value="">Unable to load machines</option>';

        alert(error.message);
    }
}

// Display records
function displayMaintenance(data = maintenanceRecords) {

    const tbody =
        document.getElementById("maintenanceTableBody");

    tbody.innerHTML = "";

    document.getElementById("maintenanceCount").textContent =
        `${data.length} records`;

    document.getElementById("emptyMaintenanceMessage").hidden =
        data.length !== 0;

    data.forEach(record => {

        const row = document.createElement("tr");

        const idCell = document.createElement("td");
        idCell.textContent = record.id;

        const machineCell = document.createElement("td");
        machineCell.textContent = record.machineName;

        const problemCell = document.createElement("td");
        problemCell.textContent = record.problem;

        const technicianCell = document.createElement("td");
        technicianCell.textContent = record.technician;

        const dateCell = document.createElement("td");
        dateCell.textContent = record.date;

        const statusCell = document.createElement("td");

        const statusBadge = document.createElement("span");

        statusBadge.className =
            `maintenance-status ${record.status
                .toLowerCase()
                .replace(" ", "-")}`;

        statusBadge.textContent = record.status;

        statusCell.appendChild(statusBadge);

        const actionCell = document.createElement("td");

        // Edit
        const editBtn = document.createElement("button");

        editBtn.className = "action-btn edit-btn";

        editBtn.innerHTML =
            '<i class="fa-solid fa-pen"></i>';

        editBtn.title = "Edit record";

        editBtn.addEventListener("click", () => {
            editMaintenance(record.id);
        });

        // Delete
        const deleteBtn = document.createElement("button");

        deleteBtn.className = "action-btn delete-btn";

        deleteBtn.innerHTML =
            '<i class="fa-solid fa-trash"></i>';

        deleteBtn.title = "Delete record";

        deleteBtn.addEventListener("click", () => {
            deleteMaintenance(record.id);
        });

        actionCell.append(editBtn, deleteBtn);

        row.append(
            idCell,
            machineCell,
            problemCell,
            technicianCell,
            dateCell,
            statusCell,
            actionCell
        );

        tbody.appendChild(row);
    });

    updateMaintenanceStats();
}

// Update statistics
function updateMaintenanceStats() {

    const total = maintenanceRecords.length;

    const pending = maintenanceRecords.filter(
        record => record.status === "Pending"
    ).length;

    const progress = maintenanceRecords.filter(
        record => record.status === "In Progress"
    ).length;

    const completed = maintenanceRecords.filter(
        record => record.status === "Completed"
    ).length;

    document.getElementById("totalMaintenance").textContent = total;

    document.getElementById("pendingMaintenance").textContent = pending;

    document.getElementById("progressMaintenance").textContent = progress;

    document.getElementById("completedMaintenance").textContent = completed;
}

// Open modal
function openMaintenanceModal() {

    loadMaintenanceMachines();

    maintenanceModal.classList.add("show");
}

// Close modal
function closeMaintenanceModal() {

    maintenanceModal.classList.remove("show");

    maintenanceForm.reset();

    document.getElementById("editMaintenanceId").value = "";

    document.getElementById("maintenanceFormTitle").textContent =
        "Add Maintenance";
}

// Add or update record
maintenanceForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const editId =
        document.getElementById("editMaintenanceId").value;

    const machineId = maintenanceMachine.value;

    const machine = maintenanceMachines.find(
        item => String(item.id) === String(machineId)
    );

    if (!machine) {
        alert("Please select a valid machine.");
        return;
    }

    const technician =
        document.getElementById("technicianName").value.trim();

    const problem =
        document.getElementById("maintenanceProblem").value.trim();

    const action =
        document.getElementById("actionTaken").value.trim();

    if (!technician || !problem) {
        alert("Please fill all required fields.");
        return;
    }

    const recordData = {

        machineId: machine.id,

        machineName: machine.name,

        problem,

        action,

        technician,

        date: document.getElementById("maintenanceDate").value,

        status: document.getElementById("maintenanceStatus").value
    };

    if (editId) {

        maintenanceRecords = maintenanceRecords.map(record =>
            record.id === editId
                ? { ...record, ...recordData }
                : record
        );

        alert("Maintenance record updated successfully!");

    } else {

        maintenanceRecords.unshift({
            id: generateMaintenanceId(),
            ...recordData
        });

        alert("Maintenance record added successfully!");
    }

    saveMaintenance();

    displayMaintenance();

    closeMaintenanceModal();
});

// Edit record
async function editMaintenance(id) {

    const record = maintenanceRecords.find(
        item => item.id === id
    );

    if (!record) return;

    await loadMaintenanceMachines();

    document.getElementById("editMaintenanceId").value =
        record.id;

    maintenanceMachine.value = record.machineId;

    document.getElementById("maintenanceProblem").value =
        record.problem;

    document.getElementById("actionTaken").value =
        record.action;

    document.getElementById("technicianName").value =
        record.technician;

    document.getElementById("maintenanceDate").value =
        record.date;

    document.getElementById("maintenanceStatus").value =
        record.status;

    document.getElementById("maintenanceFormTitle").textContent =
        "Edit Maintenance";

    maintenanceModal.classList.add("show");
}

// Delete record
function deleteMaintenance(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this maintenance record?"
    );

    if (!confirmDelete) return;

    maintenanceRecords = maintenanceRecords.filter(
        record => record.id !== id
    );

    saveMaintenance();

    filterMaintenance();
}

// Search and filter
function filterMaintenance() {

    const searchValue =
        searchMaintenance.value.toLowerCase().trim();

    const selectedStatus =
        maintenanceStatusFilter.value;

    const filteredRecords = maintenanceRecords.filter(record => {

        const matchesSearch =
            record.id.toLowerCase().includes(searchValue) ||
            record.machineName.toLowerCase().includes(searchValue) ||
            record.technician.toLowerCase().includes(searchValue) ||
            record.problem.toLowerCase().includes(searchValue);

        const matchesStatus =
            selectedStatus === "All" ||
            record.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    displayMaintenance(filteredRecords);
}

// Event listeners
document.getElementById("addMaintenanceBtn")
    .addEventListener("click", openMaintenanceModal);

document.getElementById("closeMaintenanceModal")
    .addEventListener("click", closeMaintenanceModal);

document.getElementById("cancelMaintenanceBtn")
    .addEventListener("click", closeMaintenanceModal);

searchMaintenance.addEventListener("input", filterMaintenance);

maintenanceStatusFilter.addEventListener(
    "change",
    filterMaintenance
);

// Initial setup
loadMaintenanceMachines();

displayMaintenance();
