
// ====================================
// MAINTAINX AI - ALERT MANAGEMENT
// PostgreSQL API + Read/Unread System
// ====================================

const ALERTS_API_BASE_URL = window.API_BASE_URL;

let alerts = [];
let machines = [];

// DOM Elements
const alertTableBody = document.getElementById("alertTableBody");
const alertModal = document.getElementById("alertModal");
const alertForm = document.getElementById("alertForm");

const alertMachine = document.getElementById("alertMachine");
const searchAlert = document.getElementById("searchAlert");
const severityFilter = document.getElementById("severityFilter");
const alertStatusFilter = document.getElementById("alertStatusFilter");


// Capitalize database values
function capitalize(value = "") {
    return String(value)
        .split(" ")
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}


// API Request
async function alertApiRequest(endpoint, options = {}) {

    const response = await fetch(
        `${ALERTS_API_BASE_URL}${endpoint}`,
        {
            ...options,
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
                ...options.headers
            }
        }
    );

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "API request failed");
    }

    return result;
}


// Load Machines
async function loadAlertMachines() {

    try {

        const result = await alertApiRequest("/machines");

        machines = result.machines || [];

        alertMachine.innerHTML =
            '<option value="">Choose machine</option>';

        machines.forEach(machine => {

            const option = document.createElement("option");

            option.value = machine.id;

            option.textContent =
                `${machine.name} (MX-${String(machine.id).padStart(3, "0")})`;

            alertMachine.appendChild(option);
        });

    } catch (error) {

        console.error("Machine loading error:", error.message);

        alert("Unable to load machines. Please check your connection.");
    }
}


// Load Alerts
async function loadAlerts() {

    try {

        const result = await alertApiRequest("/alerts");

        alerts = (result.alerts || []).map(alert => ({

            id: Number(alert.id),

            displayId:
                `ALT-${String(alert.id).padStart(3, "0")}`,

            machineId: Number(alert.machine_id),

            machineName: alert.machine_name || "Unknown Machine",

            message: alert.message,

            severity: capitalize(alert.severity || "low"),

            status: capitalize(alert.status || "open"),

            isRead: alert.is_read === true,

            date: alert.created_at
                ? new Date(alert.created_at).toLocaleString()
                : "N/A"

        }));

        filterAlerts();

        updateUnreadCount();

    } catch (error) {

        console.error("Alert loading error:", error.message);

        alertTableBody.innerHTML = "";

        document.getElementById("emptyAlertMessage").hidden = false;

        alert("Unable to load alerts: " + error.message);
    }
}


// Update unread notification count
function updateUnreadCount() {

    const unreadCount = alerts.filter(
        alert => !alert.isRead
    ).length;

    const notificationCount =
        document.getElementById("notificationCount");

    const notificationBtn =
        document.getElementById("notificationBtn");

    if (notificationCount) {

        notificationCount.textContent =
            unreadCount > 99 ? "99+" : unreadCount;

        notificationCount.hidden = unreadCount === 0;
    }

    if (notificationBtn) {

        const hasCritical = alerts.some(alert =>
            !alert.isRead &&
            alert.severity.toLowerCase() === "critical"
        );

        notificationBtn.classList.toggle(
            "has-critical",
            hasCritical
        );

        notificationBtn.setAttribute(
            "aria-label",
            `${unreadCount} unread notifications`
        );
    }
}


// Mark Single Alert as Read
async function markAlertAsRead(id) {

    try {

        await alertApiRequest(`/alerts/${id}/read`, {
            method: "PATCH"
        });

        await loadAlerts();

    } catch (error) {

        console.error("Mark read error:", error.message);

        alert("Unable to mark alert as read: " + error.message);
    }
}


// Mark All Alerts as Read
async function markAllAlertsAsRead() {

    const unreadCount = alerts.filter(
        alert => !alert.isRead
    ).length;

    if (unreadCount === 0) {
        alert("All alerts are already read.");
        return;
    }

    try {

        await alertApiRequest("/alerts/read-all", {
            method: "PATCH"
        });

        await loadAlerts();

        alert("All alerts marked as read!");

    } catch (error) {

        console.error("Mark all read error:", error.message);

        alert("Unable to mark all alerts as read: " + error.message);
    }
}


// Display Alerts
function displayAlerts(data = alerts) {

    alertTableBody.innerHTML = "";

    document.getElementById("alertCount").textContent =
        `${data.length} alerts`;

    document.getElementById("emptyAlertMessage").hidden =
        data.length !== 0;

    data.forEach(alert => {

        const row = document.createElement("tr");

        if (!alert.isRead) {
            row.classList.add("unread-alert-row");
        }

        // Alert ID
        const idCell = document.createElement("td");

        idCell.textContent = alert.displayId;

        // Machine
        const machineCell = document.createElement("td");

        machineCell.textContent = alert.machineName;

        // Message + Read status
        const messageCell = document.createElement("td");

        messageCell.textContent = alert.message;

        if (!alert.isRead) {

            const unreadBadge = document.createElement("span");

            unreadBadge.className = "unread-badge";

            unreadBadge.textContent = "Unread";

            unreadBadge.style.marginLeft = "8px";

            messageCell.appendChild(unreadBadge);
        }

        // Severity
        const severityCell = document.createElement("td");

        const severityBadge = document.createElement("span");

        severityBadge.className =
            `severity-badge ${alert.severity.toLowerCase()}`;

        severityBadge.textContent = alert.severity;

        severityCell.appendChild(severityBadge);

        // Status
        const statusCell = document.createElement("td");

        const statusBadge = document.createElement("span");

        statusBadge.className =
            `alert-status-badge ${alert.status.toLowerCase()}`;

        statusBadge.textContent = alert.status;

        statusCell.appendChild(statusBadge);

        // Date
        const dateCell = document.createElement("td");

        dateCell.textContent = alert.date;

        // Actions
        const actionCell = document.createElement("td");

        // Mark as Read
        if (!alert.isRead) {

            const readBtn = document.createElement("button");

            readBtn.className =
                "alert-action-btn acknowledge-btn";

            readBtn.innerHTML =
                '<i class="fa-solid fa-envelope-open"></i>';

            readBtn.title = "Mark as read";

            readBtn.addEventListener("click", () => {
                markAlertAsRead(alert.id);
            });

            actionCell.appendChild(readBtn);
        }

        // Acknowledge
        if (alert.status === "Open") {

            const acknowledgeBtn = document.createElement("button");

            acknowledgeBtn.className =
                "alert-action-btn acknowledge-btn";

            acknowledgeBtn.innerHTML =
                '<i class="fa-solid fa-eye"></i>';

            acknowledgeBtn.title = "Acknowledge alert";

            acknowledgeBtn.addEventListener("click", () => {
                updateAlertStatus(alert.id, "Acknowledged");
            });

            actionCell.appendChild(acknowledgeBtn);
        }

        // Resolve
        if (alert.status !== "Resolved") {

            const resolveBtn = document.createElement("button");

            resolveBtn.className =
                "alert-action-btn resolve-btn";

            resolveBtn.innerHTML =
                '<i class="fa-solid fa-check"></i>';

            resolveBtn.title = "Resolve alert";

            resolveBtn.addEventListener("click", () => {
                updateAlertStatus(alert.id, "Resolved");
            });

            actionCell.appendChild(resolveBtn);
        }

        // Delete
        const deleteBtn = document.createElement("button");

        deleteBtn.className = "alert-action-btn delete-btn";

        deleteBtn.innerHTML =
            '<i class="fa-solid fa-trash"></i>';

        deleteBtn.title = "Delete alert";

        deleteBtn.addEventListener("click", () => {
            deleteAlert(alert.id);
        });

        actionCell.appendChild(deleteBtn);

        row.append(
            idCell,
            machineCell,
            messageCell,
            severityCell,
            statusCell,
            dateCell,
            actionCell
        );

        alertTableBody.appendChild(row);
    });

    updateAlertStats();
}


// Statistics
function updateAlertStats() {

    document.getElementById("totalAlerts").textContent =
        alerts.length;

    document.getElementById("openAlerts").textContent =
        alerts.filter(a => a.status === "Open").length;

    document.getElementById("ackAlerts").textContent =
        alerts.filter(a => a.status === "Acknowledged").length;

    document.getElementById("resolvedAlerts").textContent =
        alerts.filter(a => a.status === "Resolved").length;
}


// Update Alert Status
async function updateAlertStatus(id, newStatus) {

    try {

        await alertApiRequest(`/alerts/${id}`, {

            method: "PUT",

            body: JSON.stringify({
                status: newStatus.toLowerCase()
            })

        });

        await loadAlerts();

    } catch (error) {

        console.error("Update alert error:", error.message);

        alert("Unable to update alert: " + error.message);
    }
}


// Delete Alert
async function deleteAlert(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this alert?"
    );

    if (!confirmDelete) return;

    try {

        await alertApiRequest(`/alerts/${id}`, {
            method: "DELETE"
        });

        await loadAlerts();

        alert("Alert deleted successfully!");

    } catch (error) {

        console.error("Delete alert error:", error.message);

        alert("Unable to delete alert: " + error.message);
    }
}


// Open Modal
async function openAlertModal() {

    await loadAlertMachines();

    if (machines.length === 0) {
        alert("Please add a machine before creating an alert.");
        return;
    }

    alertModal.classList.add("show");
}


// Close Modal
function closeAlertModal() {

    alertModal.classList.remove("show");

    alertForm.reset();
}


// Create Alert
alertForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const machineId = alertMachine.value;

    const message =
        document.getElementById("alertMessage").value.trim();

    const severity =
        document.getElementById("alertSeverity").value;

    if (!machineId || !message || !severity) {

        alert("Please fill all required fields.");

        return;
    }

    try {

        await alertApiRequest("/alerts", {

            method: "POST",

            body: JSON.stringify({

                machine_id: Number(machineId),

                message: message,

                severity: severity

            })

        });

        closeAlertModal();

        await loadAlerts();

        alert("New alert created successfully!");

    } catch (error) {

        console.error("Create alert error:", error.message);

        alert("Unable to create alert: " + error.message);
    }
});


// Search and Filters
function filterAlerts() {

    const searchValue =
        searchAlert.value.toLowerCase().trim();

    const selectedSeverity = severityFilter.value;

    const selectedStatus = alertStatusFilter.value;

    const filteredAlerts = alerts.filter(alert => {

        const matchesSearch =
            alert.displayId.toLowerCase().includes(searchValue) ||
            alert.machineName.toLowerCase().includes(searchValue) ||
            alert.message.toLowerCase().includes(searchValue);

        const matchesSeverity =
            selectedSeverity === "All" ||
            alert.severity === selectedSeverity;

        const matchesStatus =
            selectedStatus === "All" ||
            alert.status === selectedStatus;

        return matchesSearch &&
            matchesSeverity &&
            matchesStatus;
    });

    displayAlerts(filteredAlerts);
}


// Event Listeners
document.getElementById("addAlertBtn")
    .addEventListener("click", openAlertModal);

document.getElementById("closeAlertModal")
    .addEventListener("click", closeAlertModal);

document.getElementById("cancelAlertBtn")
    .addEventListener("click", closeAlertModal);

searchAlert.addEventListener("input", filterAlerts);

severityFilter.addEventListener("change", filterAlerts);
alertStatusFilter.addEventListener("change", filterAlerts);


// Initial Setup
async function initializeAlerts() {

    await loadAlertMachines();

    await loadAlerts();
}

initializeAlerts();


// Make functions available to HTML buttons
window.markAllAlertsAsRead = markAllAlertsAsRead;
