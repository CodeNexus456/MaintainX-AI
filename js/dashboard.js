
// ====================================
// MAINTAINX AI - LIVE DASHBOARD
// ====================================

document.addEventListener("DOMContentLoaded", async () => {

    const DASHBOARD_API_BASE_URL = window.API_BASE_URL;

    let healthChartInstance = null;
    let riskChartInstance = null;

    let isDashboardLoading = false;
    let hasLoadedDashboard = false;

    // DOM Elements
    const totalMachinesEl = document.getElementById("totalMachines");
    const healthyMachinesEl = document.getElementById("healthyMachines");
    const riskMachinesEl = document.getElementById("riskMachines");
    const criticalAlertsEl = document.getElementById("criticalAlerts");
    const criticalMachinesEl = document.getElementById("criticalMachines");

    const recentMachinesBody =
        document.getElementById("recentMachinesBody");

    const recentAlertsList =
        document.getElementById("recentAlertsList");

    const lastUpdated = document.getElementById("lastUpdated");
    const refreshButton = document.getElementById("refreshDashboardBtn");

    // Notification Elements
    const notificationBtn =
        document.getElementById("notificationBtn");

    const notificationCount =
        document.getElementById("notificationCount");

    const notificationDropdown =
        document.getElementById("notificationDropdown");

    const notificationDropdownList =
        document.getElementById("notificationDropdownList");


    // API Request
    async function dashboardRequest(endpoint) {

        const response = await fetch(
            `${DASHBOARD_API_BASE_URL}${endpoint}`,
            {
                method: "GET",
                credentials: "include"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "API request failed");
        }

        return result;
    }


    // Secure HTML Text
    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }


    // Update Last Refreshed Time
    function updateLastUpdated() {

        if (lastUpdated) {
            lastUpdated.textContent =
                "Last updated: " + new Date().toLocaleTimeString();
        }
    }


    // Dashboard Statistics
    function updateStats(machines, alerts) {

        const healthy = machines.filter(m =>
            String(m.status).toLowerCase() === "healthy"
        ).length;

        const atRisk = machines.filter(m =>
            String(m.status).toLowerCase().replace(/_/g, " ") === "at risk"
        ).length;

        const critical = machines.filter(m =>
            String(m.status).toLowerCase() === "critical"
        ).length;

        const criticalAlerts = alerts.filter(a =>
            String(a.severity).toLowerCase() === "critical" &&
            String(a.status).toLowerCase() !== "resolved"
        ).length;

        if (totalMachinesEl) totalMachinesEl.textContent = machines.length;
        if (healthyMachinesEl) healthyMachinesEl.textContent = healthy;
        if (riskMachinesEl) riskMachinesEl.textContent = atRisk;
        if (criticalAlertsEl) criticalAlertsEl.textContent = criticalAlerts;
        if (criticalMachinesEl) criticalMachinesEl.textContent = critical;

        return {
            healthy,
            atRisk,
            critical
        };
    }


    // Update Notification Count
    function updateNotificationCount(alerts) {

        if (!notificationCount || !notificationBtn) return;

        const unreadAlerts = alerts.filter(alert =>
            alert.is_read === false
        );

        const count = unreadAlerts.length;

        notificationCount.textContent =
            count > 99 ? "99+" : count;

        notificationCount.hidden = count === 0;

        const hasCritical = unreadAlerts.some(alert =>
            String(alert.severity || "").toLowerCase() === "critical"
        );

        notificationBtn.classList.toggle(
            "has-critical",
            hasCritical
        );

        notificationBtn.setAttribute(
            "aria-label",
            `${count} unread notifications`
        );

        notificationBtn.setAttribute(
            "title",
            `${count} unread notifications`
        );
    }


    // Notification Dropdown
    function displayNotificationDropdown(alerts) {

        if (!notificationDropdownList) return;

        const latestAlerts = [...alerts]
            .sort((a, b) =>
                new Date(b.created_at) - new Date(a.created_at)
            )
            .slice(0, 5);

        notificationDropdownList.innerHTML = "";

        if (latestAlerts.length === 0) {

            notificationDropdownList.innerHTML =
                '<p class="notification-empty">No notifications yet.</p>';

            return;
        }

        latestAlerts.forEach(alert => {

            const item = document.createElement("div");

            item.className = "notification-item";

            if (alert.is_read === false) {
                item.classList.add("unread");
            }

            const severity = String(
                alert.severity || "low"
            ).toLowerCase();

            const content = document.createElement("div");

            content.className = "notification-item-content";

            const severityLabel = document.createElement("strong");

            severityLabel.className = `notification-severity ${severity}`;

            severityLabel.textContent = severity.toUpperCase();

            const message = document.createElement("p");

            message.textContent =
                alert.message || "New machine alert";

            const machine = document.createElement("small");

            machine.textContent =
                alert.machine_name || "Unknown Machine";

            const time = document.createElement("small");

            time.className = "notification-time";

            time.textContent = timeAgo(alert.created_at);

            content.append(
                severityLabel,
                message,
                machine,
                time
            );

            item.appendChild(content);

            item.addEventListener("click", () => {
                window.location.href = "alerts.html";
            });

            notificationDropdownList.appendChild(item);

        });
    }


    // Toggle Notification Dropdown
    if (notificationBtn && notificationDropdown) {

        notificationDropdown.hidden = true;

        notificationBtn.addEventListener("click", event => {

            event.stopPropagation();

            notificationDropdown.hidden =
                !notificationDropdown.hidden;

        });

        notificationDropdown.addEventListener("click", event => {
            event.stopPropagation();
        });

        document.addEventListener("click", event => {

            if (
                !event.target.closest(".notification-wrapper")
            ) {
                notificationDropdown.hidden = true;
            }

        });
    }


    // Health Chart
    function createHealthChart(stats) {

        const canvas = document.getElementById("healthChart");

        if (!canvas || typeof Chart === "undefined") return;

        if (healthChartInstance) {

            healthChartInstance.data.datasets[0].data = [
                stats.healthy,
                stats.atRisk,
                stats.critical
            ];

            healthChartInstance.update();

            return;
        }

        healthChartInstance = new Chart(canvas, {

            type: "doughnut",

            data: {
                labels: ["Healthy", "At Risk", "Critical"],

                datasets: [{
                    data: [
                        stats.healthy,
                        stats.atRisk,
                        stats.critical
                    ],

                    backgroundColor: [
                        "#16a36a",
                        "#e99426",
                        "#e34b4b"
                    ],

                    borderWidth: 0,
                    hoverOffset: 7
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom",

                        labels: {
                            usePointStyle: true,
                            padding: 20
                        }
                    }
                },

                cutout: "70%"
            }
        });
    }


     // Interactive AI Prediction Risk Chart
function createRiskChart(predictions = []) {

    const canvas = document.getElementById("riskChart");

    if (!canvas || typeof Chart === "undefined") return;

    const today = new Date();
    const labels = [];
    const dailyScores = [];
    const dailyRecords = [];

    // Last 7 days
    for (let i = 6; i >= 0; i--) {

        const date = new Date(today);
        date.setHours(0, 0, 0, 0);
        date.setDate(date.getDate() - i);

        labels.push(
            date.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short"
            })
        );

        const records = predictions.filter(prediction => {

            const predictionDate = new Date(prediction.created_at);

            return (
                !isNaN(predictionDate.getTime()) &&
                predictionDate.getFullYear() === date.getFullYear() &&
                predictionDate.getMonth() === date.getMonth() &&
                predictionDate.getDate() === date.getDate()
            );
        });

        dailyRecords.push(records);

        if (records.length > 0) {

            const average = records.reduce(
                (total, prediction) =>
                    total + Number(prediction.failure_score || 0),
                0
            ) / records.length;

            dailyScores.push(Number(average.toFixed(2)));

        } else {

            dailyScores.push(null);
        }
    }

    if (riskChartInstance) {
        riskChartInstance.destroy();
    }

    riskChartInstance = new Chart(canvas, {

        type: "line",

        data: {
            labels: labels,

            datasets: [{
                label: "Average AI Failure Score",
                data: dailyScores,

                borderColor: "#2563eb",
                backgroundColor: "rgba(37, 99, 235, 0.10)",

                fill: true,
                tension: 0.4,
                borderWidth: 3,
                pointRadius: 8,
                pointHoverRadius: 9,
                spanGaps: true
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                mode: "nearest",
                intersect: true
            },

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {

                    callbacks: {

                        label: function(context) {

                            return `Daily Average: ${context.parsed.y}%`;
                        },

                        afterBody: function(context) {

                            const index = context[0].dataIndex;
                            const records = dailyRecords[index];

                            if (!records || records.length === 0) {
                                return ["No predictions"];
                            }

                            const details = [
                                `Total Predictions: ${records.length}`,
                                "Individual Predictions:"
                            ];

                            records.forEach((prediction, i) => {

                                details.push(
                                    `${i + 1}. ${prediction.machine_name || "Machine"}`
                                );

                                details.push(
                                    `   Score: ${Number(prediction.failure_score).toFixed(2)}% | Risk: ${prediction.risk_level}`
                                );
                            });

                            return details;
                        }
                    }
                }
            },

            scales: {

                y: {
                    beginAtZero: true,
                    max: 100,

                    ticks: {
                        callback: value => value + "%"
                    }
                }
            }
        }
    });
}

    // Recent Machines
    function displayRecentMachines(machines) {

        if (!recentMachinesBody) return;

        if (!machines.length) {

            recentMachinesBody.innerHTML = `
                <tr>
                    <td colspan="3">No machines found</td>
                </tr>
            `;

            return;
        }

        const recentMachines = machines.slice(0, 4);

        recentMachinesBody.innerHTML = recentMachines.map(machine => {

            const status = String(machine.status || "unknown")
                .toLowerCase()
                .replace(/_/g, " ");

            let statusClass = "risk";

            if (status === "healthy") {
                statusClass = "healthy";
            }

            if (status === "critical") {
                statusClass = "critical";
            }

            const displayStatus = status.replace(
                /\b\w/g,
                char => char.toUpperCase()
            );

            return `
                <tr>
                    <td>${escapeHTML(machine.name)}</td>

                    <td>${escapeHTML(machine.location || "N/A")}</td>

                    <td>
                        <span class="status ${statusClass}">
                            ${escapeHTML(displayStatus)}
                        </span>
                    </td>
                </tr>
            `;

        }).join("");
    }


    // Time Ago
    function timeAgo(dateValue) {

        if (!dateValue) return "Date unavailable";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "Date unavailable";
        }

        const seconds = Math.floor(
            (Date.now() - date.getTime()) / 1000
        );

        if (seconds < 60) return "Just now";

        if (seconds < 3600) {
            return `${Math.floor(seconds / 60)} minutes ago`;
        }

        if (seconds < 86400) {
            return `${Math.floor(seconds / 3600)} hours ago`;
        }

        return `${Math.floor(seconds / 86400)} days ago`;
    }


    // Recent Alerts
    function displayRecentAlerts(alerts) {

        if (!recentAlertsList) return;

        if (!alerts.length) {
            recentAlertsList.innerHTML = "<p>No alerts available</p>";
            return;
        }

        const recentAlerts = [...alerts]
            .sort((a, b) =>
                new Date(b.created_at) - new Date(a.created_at)
            )
            .slice(0, 3);

        recentAlertsList.innerHTML = recentAlerts.map(alert => {

            const severity = String(
                alert.severity || "low"
            ).toLowerCase();

            const status = String(
                alert.status || "open"
            ).toLowerCase();

            const isRead = alert.is_read === true;

            let iconClass = "orange-bg";
            let icon = "fa-gauge-high";

            if (severity === "critical") {
                iconClass = "red-bg";
                icon = "fa-triangle-exclamation";
            } else if (severity === "high") {
                iconClass = "red-bg";
                icon = "fa-circle-exclamation";
            } else if (severity === "medium") {
                iconClass = "orange-bg";
                icon = "fa-temperature-half";
            } else if (severity === "low") {
                iconClass = "green-bg";
                icon = "fa-circle-info";
            }

            const statusClass = {
                open: "status-open",
                acknowledged: "status-acknowledged",
                resolved: "status-resolved"
            }[status] || "status-open";

            const formattedStatus =
                status.charAt(0).toUpperCase() + status.slice(1);

            return `
                <div class="alert-item ${isRead ? "read" : "unread"}">

                    <span class="alert-icon ${iconClass}">
                        <i class="fa-solid ${icon}"></i>
                    </span>

                    <div class="alert-content">

                        <h4>${escapeHTML(alert.message)}</h4>

                        <p>
                            ${escapeHTML(
                                alert.machine_name || "Unknown machine"
                            )}
                        </p>

                        <div class="alert-meta">

                            <span class="alert-severity ${iconClass}">
                                ${escapeHTML(severity.toUpperCase())}
                            </span>

                            <span class="alert-status ${statusClass}">
                                ${escapeHTML(formattedStatus)}
                            </span>

                            <small>
                                ${escapeHTML(timeAgo(alert.created_at))}
                            </small>

                            <small>
                                ${isRead ? "Read" : "Unread"}
                            </small>

                        </div>

                    </div>

                </div>
            `;

        }).join("");
    }


    // Loading State
    function showLoadingState() {

        if (totalMachinesEl) totalMachinesEl.textContent = "...";
        if (healthyMachinesEl) healthyMachinesEl.textContent = "...";
        if (riskMachinesEl) riskMachinesEl.textContent = "...";
        if (criticalAlertsEl) criticalAlertsEl.textContent = "...";
        if (criticalMachinesEl) criticalMachinesEl.textContent = "...";

        if (recentMachinesBody) {
            recentMachinesBody.innerHTML =
                '<tr><td colspan="3">Loading machines...</td></tr>';
        }

        if (recentAlertsList) {
            recentAlertsList.innerHTML = "<p>Loading alerts...</p>";
        }

        if (notificationDropdownList) {
            notificationDropdownList.innerHTML =
                '<p class="notification-empty">Loading notifications...</p>';
        }
    }


    // Loading Error
    function showLoadingError() {

        if (totalMachinesEl) totalMachinesEl.textContent = "—";
        if (healthyMachinesEl) healthyMachinesEl.textContent = "—";
        if (riskMachinesEl) riskMachinesEl.textContent = "—";
        if (criticalAlertsEl) criticalAlertsEl.textContent = "—";
        if (criticalMachinesEl) criticalMachinesEl.textContent = "—";

        if (recentMachinesBody) {
            recentMachinesBody.innerHTML =
                '<tr><td colspan="3">Unable to load machines. Please try again.</td></tr>';
        }

        if (recentAlertsList) {
            recentAlertsList.innerHTML =
                "<p>Unable to load alerts. Please try again.</p>";
        }

        if (notificationCount) {
            notificationCount.hidden = true;
        }

        if (notificationBtn) {
            notificationBtn.classList.remove("has-critical");
        }

        if (notificationDropdownList) {
            notificationDropdownList.innerHTML =
                '<p class="notification-empty">Unable to load notifications.</p>';
        }
    }


    // Load Dashboard Data
    async function loadDashboard() {

        if (isDashboardLoading) return;

        isDashboardLoading = true;

        if (!hasLoadedDashboard) {
            showLoadingState();
        }

        if (refreshButton) {
            refreshButton.classList.add("refreshing");
            refreshButton.disabled = true;
        }

        try {

            const [machineResult, alertResult, predictionResult] = await Promise.all([

    dashboardRequest("/machines"),

    dashboardRequest("/alerts"),

    dashboardRequest("/predictions/history").catch(error => {
        console.error("Prediction history error:", error);
        return { predictions: [] };
    })

]);



            const machines = machineResult.machines || [];
            const alerts = alertResult.alerts || [];

            const predictions = predictionResult.predictions || [];
            // Update Statistics
            const stats = updateStats(machines, alerts);

            // Update Charts
            createHealthChart(stats);
            createRiskChart(predictions);
            // Update Recent Machines
            displayRecentMachines(machines);

            // Update Recent Alerts
            displayRecentAlerts(alerts);

            // Update Notification Badge
            updateNotificationCount(alerts);

            // Update Notification Dropdown
            displayNotificationDropdown(alerts);

            hasLoadedDashboard = true;

            updateLastUpdated();

            console.log("Live Dashboard loaded:", {
                machines,
                alerts
            });

        } catch (error) {

            console.error("Dashboard error:", error);

            if (!hasLoadedDashboard) {

                showLoadingError();

                if (lastUpdated) {
                    lastUpdated.textContent = "Unable to load dashboard";
                }

            } else {

                if (lastUpdated) {
                    lastUpdated.textContent =
                        "Refresh failed. Showing previous data.";
                }
            }

        } finally {

            isDashboardLoading = false;

            if (refreshButton) {
                refreshButton.classList.remove("refreshing");
                refreshButton.disabled = false;
            }
        }
    }



    // Initial Dashboard Load
    await loadDashboard();


    // Manual Refresh
    if (refreshButton) {

        refreshButton.addEventListener("click", () => {
            loadDashboard();
        });
    }


    // Automatic Refresh Every 30 Seconds
    setInterval(() => {
        loadDashboard();
    }, 30000);


    console.log("MaintainX AI Dashboard initialized");

});
