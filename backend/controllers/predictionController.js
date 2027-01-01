
const pool = require("../config/db");

const ML_SERVICE_URL =
    process.env.ML_SERVICE_URL || "http://127.0.0.1:8000";

const predictMachineFailure = async (req, res) => {
    const {
        machine_id,
        air_temperature,
        process_temperature,
        rpm,
        torque,
        tool_wear
    } = req.body;

    // Validate machine ID
    const machineId = Number(machine_id);

    if (!Number.isInteger(machineId) || machineId <= 0) {
        return res.status(400).json({
            success: false,
            message: "Valid machine_id is required"
        });
    }

    // Validate sensor readings
    const sensorData = {
        air_temperature,
        process_temperature,
        rpm,
        torque,
        tool_wear
    };

    for (const [key, value] of Object.entries(sensorData)) {
        if (
            value === undefined ||
            value === null ||
            value === "" ||
            !Number.isFinite(Number(value))
        ) {
            return res.status(400).json({
                success: false,
                message: `${key} must be a valid number`
            });
        }

        sensorData[key] = Number(value);
    }

    let client;
let generatedAlert = null;

    try {
        // Check whether machine exists
        const machineResult = await pool.query(
            "SELECT id, name FROM machines WHERE id = $1",
            [machineId]
        );

        if (machineResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Machine not found"
            });
        }

        const machine = machineResult.rows[0];

        // Call Python ML prediction service
        const mlResponse = await fetch(
            `${ML_SERVICE_URL}/predict`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(sensorData),
                signal: AbortSignal.timeout(10000)
            }
        );

        const mlResponseText = await mlResponse.text();

        let mlResult;

        try {
            mlResult = JSON.parse(mlResponseText);
        } catch (parseError) {
            console.error("ML SERVICE RESPONSE DEBUG:", {
                url: `${ML_SERVICE_URL}/predict`,
                status: mlResponse.status,
                contentType: mlResponse.headers.get("content-type"),
                response: mlResponseText.slice(0, 500)
            });

            throw new Error("ML service returned a non-JSON response");
        }

        if (!mlResponse.ok || !mlResult.success) {
            return res.status(502).json({
                success: false,
                message: mlResult.message || "ML prediction failed"
            });
        }

        // Save sensor readings and prediction
        client = await pool.connect();

        await client.query("BEGIN");

        const sensorResult = await client.query(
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
            RETURNING id, created_at`,
            [
                machineId,
                sensorData.air_temperature,
                sensorData.process_temperature,
                sensorData.rpm,
                sensorData.torque,
                sensorData.tool_wear,
                "ml_prediction"
            ]
        );

        const predictionResult = await client.query(
            `INSERT INTO predictions
            (
                machine_id,
                failure_score,
                risk_level,
                model_version
            )
            VALUES ($1, $2, $3, $4)
            RETURNING id, created_at`,
            [
                machineId,
                mlResult.failure_score,
                mlResult.risk_level,
                mlResult.model_version
            ]
        );
                // AUTOMATIC ML ALERT GENERATION

        const failurePercentage = Number(mlResult.failure_score);

        let alertSeverity = null;

        if (failurePercentage >= 60) {
            alertSeverity = "critical";
        } else if (failurePercentage >= 30) {
            alertSeverity = "medium";
        }

        if (alertSeverity) {
            const existingAlert = await client.query(
                `SELECT id
                 FROM alerts
                 WHERE machine_id = $1
                 AND status = 'open'
                 AND message LIKE 'AI prediction detected%'
                 LIMIT 1`,
                [machineId]
            );

            if (existingAlert.rows.length === 0) {
                const alertResult = await client.query(
                    `INSERT INTO alerts
                    (machine_id, message, severity, status)
                    VALUES ($1, $2, $3, 'open')
                    RETURNING *`,
                    [
                        machineId,
                        `AI prediction detected ${alertSeverity} failure risk. Failure score: ${failurePercentage.toFixed(2)}%`,
                        alertSeverity
                    ]
                );

                generatedAlert = alertResult.rows[0];

                console.log(
                    "Automatic ML alert created:",
                    generatedAlert.id
                );
            }
        }

        await client.query("COMMIT");

                return res.status(201).json({
            success: true,
            message: "Prediction generated successfully",
            machine: machine,
            sensor_reading: sensorResult.rows[0],
            prediction: {
                ...predictionResult.rows[0],
                failure_score: mlResult.failure_score,
                risk_level: mlResult.risk_level,
                model_version: mlResult.model_version,
                prediction_class: mlResult.prediction
            },
            generated_alert: generatedAlert
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Prediction Controller Error:", error.message);

        if (error.name === "TimeoutError" || error.name === "AbortError") {
            return res.status(504).json({
                success: false,
                message: "ML service request timed out"
            });
        }

        if (error.cause?.code === "ECONNREFUSED") {
            return res.status(503).json({
                success: false,
                message: "ML service is not running"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to generate prediction"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};


const getPredictionHistory = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                p.id,
                p.machine_id,
                m.name AS machine_name,
                p.failure_score,
                p.risk_level,
                p.model_version,
                p.created_at
            FROM predictions p
            LEFT JOIN machines m
                ON p.machine_id = m.id
            ORDER BY p.created_at DESC
            LIMIT 100`
        );

        res.status(200).json({
            success: true,
            count: result.rows.length,
            predictions: result.rows
        });

    } catch (error) {
        console.error(
            "Prediction History Error:",
            error.message
        );

        res.status(500).json({
            success: false,
            message: "Unable to fetch prediction history"
        });
    }
};

module.exports = {
    predictMachineFailure,
    getPredictionHistory
};
