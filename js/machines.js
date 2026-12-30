
// ==================================
// MAINTAINX AI - MACHINES MANAGEMENT
// PostgreSQL API Integration
// ==================================

const API_URL = "http://127.0.0.1:5001/api/machines";

// HTML ELEMENTS
const machineTableBody = document.getElementById("machineTableBody");
const machineModal = document.getElementById("machineModal");
const machineForm = document.getElementById("machineForm");

const openFormBtn = document.getElementById("openFormBtn");
const closeFormBtn = document.getElementById("closeFormBtn");
const cancelFormBtn = document.getElementById("cancelFormBtn");

const searchMachine = document.getElementById("searchMachine");
const statusFilter = document.getElementById("statusFilter");

let machines = [];

// ==================================
// API REQUEST
// ==================================

async function machineRequest(endpoint = "", options = {}) {

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}

// ==================================
// FETCH MACHINES
// ==================================

async function fetchMachines() {

    try {

        const data = await machineRequest();

        machines = data.machines.map(machine => ({
            id: machine.id,
            name: machine.name,
            type: machine.machine_type,
            location: machine.location,
            status: formatStatus(machine.status)
        }));

        displayMachines();

    } catch (error) {

        console.error("Fetch machines error:", error);
        alert(error.message);

    }
}

// ==================================
// FORMAT STATUS
// ==================================

function formatStatus(status) {

    const value = status.toLowerCase();

    if (value === "at risk") return "At Risk";

    if (value === "critical") return "Critical";

    return "Healthy";
}

// ==================================
// DISPLAY MACHINES
// ==================================

function displayMachines(data = machines) {

    machineTableBody.innerHTML = "";

    document.getElementById("machineCount").textContent =
        `${data.length} machines`;

    document.getElementById("emptyMessage").hidden =
        data.length !== 0;

    data.forEach(machine => {

        const row = document.createElement("tr");

        const idCell = document.createElement("td");
        idCell.textContent = `MX-${String(machine.id).padStart(3, "0")}`;

        const nameCell = document.createElement("td");
        nameCell.textContent = machine.name;

        const typeCell = document.createElement("td");
        typeCell.textContent = machine.type;

        const locationCell = document.createElement("td");
        locationCell.textContent = machine.location;

        const statusCell = document.createElement("td");
        const statusBadge = document.createElement("span");

        statusBadge.className =
            `status-badge ${machine.status.toLowerCase().replace(" ", "-")}`;

        statusBadge.textContent = machine.status;
        statusCell.appendChild(statusBadge);

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.className = "action-btn edit-btn";
        editButton.innerHTML = '<i class="fa-solid fa-pen"></i>';
        editButton.title = "Edit machine";
        editButton.addEventListener("click", () => editMachine(machine.id));

        const deleteButton = document.createElement("button");
        deleteButton.className = "action-btn delete-btn";
        deleteButton.innerHTML = '<i class="fa-solid fa-trash"></i>';
        deleteButton.title = "Delete machine";
        deleteButton.addEventListener("click", () => deleteMachine(machine.id));

        actionCell.append(editButton, deleteButton);

        row.append(
            idCell,
            nameCell,
            typeCell,
            locationCell,
            statusCell,
            actionCell
        );

        machineTableBody.appendChild(row);

    });

    updateStatistics();
}

// ==================================
// UPDATE STATISTICS
// ==================================

function updateStatistics() {

    const total = machines.length;

    const healthy = machines.filter(
        machine => machine.status === "Healthy"
    ).length;

    const risk = machines.filter(
        machine => machine.status === "At Risk"
    ).length;

    const critical = machines.filter(
        machine => machine.status === "Critical"
    ).length;

    document.getElementById("totalMachines").textContent = total;
    document.getElementById("healthyMachines").textContent = healthy;
    document.getElementById("riskMachines").textContent = risk;
    document.getElementById("criticalMachines").textContent = critical;
}

// ==================================
// MODAL
// ==================================

function openModal() {

    machineModal.classList.add("show");

}

function closeModal() {

    machineModal.classList.remove("show");

    machineForm.reset();

    document.getElementById("editMachineId").value = "";

    document.getElementById("formTitle").textContent =
        "Add New Machine";

}

// ==================================
// ADD / UPDATE MACHINE
// ==================================

machineForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const editId = document.getElementById("editMachineId").value;

    const machineData = {

        name: document.getElementById("machineName").value.trim(),

        machine_type: document.getElementById("machineType").value.trim(),

        location: document.getElementById("machineLocation").value.trim(),

        status: document.getElementById("machineStatus").value

    };

    if (
        !machineData.name ||
        !machineData.machine_type ||
        !machineData.location ||
        !machineData.status
    ) {

        alert("Please fill all fields.");
        return;

    }

    try {

        if (editId) {

            await machineRequest(`/${editId}`, {
                method: "PUT",
                body: JSON.stringify(machineData)
            });

            alert("Machine updated successfully!");

        } else {

            await machineRequest("", {
                method: "POST",
                body: JSON.stringify(machineData)
            });

            alert("Machine added successfully!");

        }

        closeModal();

        await fetchMachines();

    } catch (error) {

        console.error("Save machine error:", error);
        alert(error.message);

    }

});

// ==================================
// EDIT MACHINE
// ==================================

function editMachine(id) {

    const machine = machines.find(
        machine => machine.id === id
    );

    if (!machine) return;

    document.getElementById("editMachineId").value = machine.id;

    document.getElementById("machineName").value = machine.name;

    document.getElementById("machineType").value = machine.type;

    document.getElementById("machineLocation").value = machine.location;

    document.getElementById("machineStatus").value = machine.status;

    document.getElementById("formTitle").textContent = "Edit Machine";

    openModal();

}

// ==================================
// DELETE MACHINE
// ==================================

async function deleteMachine(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this machine?"
    );

    if (!confirmDelete) return;

    try {

        await machineRequest(`/${id}`, {
            method: "DELETE"
        });

        alert("Machine deleted successfully!");

        await fetchMachines();

    } catch (error) {

        console.error("Delete machine error:", error);
        alert(error.message);

    }

}

// ==================================
// SEARCH AND FILTER
// ==================================

function filterMachines() {

    const searchValue = searchMachine.value.toLowerCase().trim();

    const selectedStatus = statusFilter.value;

    const filteredMachines = machines.filter(machine => {

        const matchesSearch =
            machine.name.toLowerCase().includes(searchValue) ||
            String(machine.id).includes(searchValue) ||
            `MX-${String(machine.id).padStart(3, "0")}`
                .toLowerCase().includes(searchValue) ||
            machine.location.toLowerCase().includes(searchValue);

        const matchesStatus =
            selectedStatus === "All" ||
            machine.status === selectedStatus;

        return matchesSearch && matchesStatus;

    });

    displayMachines(filteredMachines);

}

// ==================================
// EVENT LISTENERS
// ==================================

openFormBtn.addEventListener("click", openModal);

closeFormBtn.addEventListener("click", closeModal);

cancelFormBtn.addEventListener("click", closeModal);

searchMachine.addEventListener("input", filterMachines);

statusFilter.addEventListener("change", filterMachines);

// ==================================
// INITIAL LOAD
// ==================================

fetchMachines();
