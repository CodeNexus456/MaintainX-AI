
const pool = require("../config/db");

// GET ALL MACHINES
const getMachines = async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM machines ORDER BY id DESC"
        );

        res.status(200).json({
            success: true,
            count: result.rows.length,
            machines: result.rows
        });

    } catch (error) {
        console.error("Get machines error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch machines"
        });
    }
};

// ADD MACHINE
const addMachine = async (req, res) => {
    try {
        const { name, machine_type, location, status } = req.body;

        if (!name || !machine_type || !location || !status) {
            return res.status(400).json({
                success: false,
                message: "All machine fields are required"
            });
        }

        const allowedStatuses = ["Healthy", "At Risk", "Critical"];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid machine status"
            });
        }

        const result = await pool.query(
            `INSERT INTO machines
            (name, machine_type, location, status)
            VALUES ($1, $2, $3, $4)
            RETURNING *`,
            [name.trim(), machine_type.trim(), location.trim(), status.toLowerCase()]
        );

        res.status(201).json({
            success: true,
            message: "Machine added successfully",
            machine: result.rows[0]
        });

    } catch (error) {
        console.error("Add machine error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to add machine"
        });
    }
};

// UPDATE MACHINE
const updateMachine = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, machine_type, location, status } = req.body;

        if (!/^\d+$/.test(id) || Number(id) < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid machine ID"
            });
        }

        if (!name || !machine_type || !location || !status) {
            return res.status(400).json({
                success: false,
                message: "All machine fields are required"
            });
        }

        const allowedStatuses = ["Healthy", "At Risk", "Critical"];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid machine status"
            });
        }

        const result = await pool.query(
            `UPDATE machines
            SET name = $1,
                machine_type = $2,
                location = $3,
                status = $4
            WHERE id = $5
            RETURNING *`,
            [name.trim(), machine_type.trim(), location.trim(), status.toLowerCase(), id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Machine not found"
            });
        }

        res.json({
            success: true,
            message: "Machine updated successfully",
            machine: result.rows[0]
        });

    } catch (error) {
        console.error("Update machine error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update machine"
        });
    }
};

// DELETE MACHINE
const deleteMachine = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id) || Number(id) < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid machine ID"
            });
        }

        const result = await pool.query(
            "DELETE FROM machines WHERE id = $1 RETURNING id",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Machine not found"
            });
        }

        res.json({
            success: true,
            message: "Machine deleted successfully"
        });

    } catch (error) {
        console.error("Delete machine error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to delete machine"
        });
    }
};

module.exports = {
    getMachines,
    addMachine,
    updateMachine,
    deleteMachine
};
