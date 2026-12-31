
const pool = require("../config/db");

// Save sensor reading
const addSensorReading = async (req, res) => {
    const {
        machine_id,
        air_temperature,
        process_temperature,
        rpm,
        torque,
        tool_wear
    } = req.body;

    const machineId = Number(machine_id);

    if (!Number.isInteger(machineId) || machineId <= 0) {
        return res.status(400).json({
            success: false,
            message: "Valid machine_id is required"
        });
    }

    const readings = {
        air_temperature,
        process_temperature,
        rpm,
        torque,
        tool_wear
    };

    for (const [key, value] of Object.entries(readings)) {
        if (
            value === undefined ||
            value === null ||
            value === "" ||
            !Number.isFinite(Number(value)) ||
            Number(value) < 0
        ) {
            return res.status(400).json({
                success: false,
                message: `${key} must be a valid non-negative number`
            });
        }

        readings[key] = Number(value);
    }

    try {
        const result = await pool.query(
            `INSERT INTO sensor_readings
            (
                machine_id,
                air_temperature,
                process_temperature,
                rpm,
                torque,
                tool_wear,
                source
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *`,
            [
                machineId,
                readings.air_temperature,
                readings.process_temperature,
                readings.rpm,
                readings.torque,
                readings.tool_wear,
                "simulated"
            ]
        );

        res.status(201).json({
            success: true,
            message: "Sensor reading saved successfully",
            reading: result.rows[0]
        });

    } catch (error) {
        console.error("Sensor Reading Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to save sensor reading"
        });
    }
};

// Get sensor history
const getSensorReadings = async (req, res) => {
    try {
        const { machine_id } = req.query;

        const values = [];
        let query = `
            SELECT
                s.*,
                m.name AS machine_name
            FROM sensor_readings s
            LEFT JOIN machines m ON s.machine_id = m.id
        `;

        if (machine_id) {
            const machineId = Number(machine_id);

            if (!Number.isInteger(machineId) || machineId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid machine_id"
                });
            }

            query += " WHERE s.machine_id = $1";
            values.push(machineId);
        }

        query += " ORDER BY s.created_at DESC LIMIT 100";

        const result = await pool.query(query, values);

        res.status(200).json({
            success: true,
            count: result.rows.length,
            readings: result.rows
        });

    } catch (error) {
        console.error("Sensor History Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch sensor readings"
        });
    }
};

module.exports = {
    addSensorReading,
    getSensorReadings
};
