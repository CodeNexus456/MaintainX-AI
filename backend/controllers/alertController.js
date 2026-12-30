
const pool = require("../config/db");

// GET ALL ALERTS
const getAlerts = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                a.id,
                a.machine_id,
                m.name AS machine_name,
                a.message,
                a.severity,
                a.status,
                a.is_read,
                a.created_at
            FROM alerts a
            LEFT JOIN machines m ON a.machine_id = m.id
            ORDER BY a.id DESC
        `);

        res.json({
            success: true,
            count: result.rows.length,
            alerts: result.rows
        });

    } catch (error) {
        console.error("Get alerts error:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to fetch alerts"
        });
    }
};

// GET UNREAD ALERT COUNT
const getUnreadCount = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT COUNT(*) AS unread_count
            FROM alerts
            WHERE is_read = FALSE
        `);

        res.json({
            success: true,
            unreadCount: Number(result.rows[0].unread_count)
        });

    } catch (error) {
        console.error("Unread count error:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to fetch unread count"
        });
    }
};

// MARK SINGLE ALERT AS READ
const markAlertRead = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id) || Number(id) < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid alert ID"
            });
        }

        const result = await pool.query(`
            UPDATE alerts
            SET is_read = TRUE
            WHERE id = $1
            RETURNING *
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Alert not found"
            });
        }

        res.json({
            success: true,
            message: "Alert marked as read",
            alert: result.rows[0]
        });

    } catch (error) {
        console.error("Mark alert read error:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to mark alert as read"
        });
    }
};

// MARK ALL ALERTS AS READ
const markAllAlertsRead = async (req, res) => {
    try {
        const result = await pool.query(`
            UPDATE alerts
            SET is_read = TRUE
            WHERE is_read = FALSE
            RETURNING id
        `);

        res.json({
            success: true,
            message: "All alerts marked as read",
            updatedCount: result.rowCount
        });

    } catch (error) {
        console.error("Mark all alerts read error:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to mark all alerts as read"
        });
    }
};

// CREATE ALERT
const addAlert = async (req, res) => {
    try {
        const { machine_id, message, severity } = req.body;

        const allowedSeverities = ["Low", "Medium", "High", "Critical"];

        if (!machine_id || !message?.trim() || !severity) {
            return res.status(400).json({
                success: false,
                message: "Machine, message and severity are required"
            });
        }

        if (!/^\d+$/.test(String(machine_id))) {
            return res.status(400).json({
                success: false,
                message: "Invalid machine ID"
            });
        }

        if (!allowedSeverities.includes(severity)) {
            return res.status(400).json({
                success: false,
                message: "Invalid alert severity"
            });
        }

        const machine = await pool.query(
            "SELECT id FROM machines WHERE id = $1",
            [machine_id]
        );

        if (machine.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Machine not found"
            });
        }

        const result = await pool.query(`
            INSERT INTO alerts (machine_id, message, severity, status)
            VALUES ($1, $2, $3, 'open')
            RETURNING *
        `, [machine_id, message.trim(), severity.toLowerCase()]);

        res.status(201).json({
            success: true,
            message: "Alert created successfully",
            alert: result.rows[0]
        });

    } catch (error) {
        console.error("Add alert error:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to create alert"
        });
    }
};

// UPDATE ALERT STATUS
const updateAlert = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!/^\d+$/.test(id) || Number(id) < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid alert ID"
            });
        }

        const allowedStatuses = ["open", "acknowledged", "resolved"];

        if (!allowedStatuses.includes(String(status).toLowerCase())) {
            return res.status(400).json({
                success: false,
                message: "Invalid alert status"
            });
        }

        const result = await pool.query(`
            UPDATE alerts
            SET status = $1
            WHERE id = $2
            RETURNING *
        `, [status.toLowerCase(), id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Alert not found"
            });
        }

        res.json({
            success: true,
            message: "Alert updated successfully",
            alert: result.rows[0]
        });

    } catch (error) {
        console.error("Update alert error:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to update alert"
        });
    }
};

// DELETE ALERT
const deleteAlert = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id) || Number(id) < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid alert ID"
            });
        }

        const result = await pool.query(
            "DELETE FROM alerts WHERE id = $1 RETURNING id",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Alert not found"
            });
        }

        res.json({
            success: true,
            message: "Alert deleted successfully"
        });

    } catch (error) {
        console.error("Delete alert error:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to delete alert"
        });
    }
};

module.exports = {
    getAlerts,
    getUnreadCount,
    markAlertRead,
    markAllAlertsRead,
    addAlert,
    updateAlert,
    deleteAlert
};
