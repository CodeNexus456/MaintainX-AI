

require("dotenv").config();

const pool = require("./config/db");

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");

const authRoutes = require("./routes/authRoutes");
const machineRoutes = require("./routes/machineRoutes");
const alertRoutes = require("./routes/alertRoutes");
const predictionRoutes = require("./routes/predictionRoutes");
const sensorRoutes = require("./routes/sensorRoutes");

const app = express();


// Middleware
app.use(helmet());

const allowedOrigins = [
    process.env.FRONTEND_URL,
    "http://127.0.0.1:5500",
    "http://localhost:5500"
].filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error("Not allowed by CORS"));
    },
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan("dev"));

// Authentication Routes
app.use("/api/auth", authRoutes);

// Machine Routes
app.use("/api/machines", machineRoutes);
// Alert Routes
app.use("/api/alerts", alertRoutes);
// ML Prediction Routes
app.use("/api/predictions", predictionRoutes);
// Sensor Monitoring Routes
app.use("/api/sensors", sensorRoutes);

// Home Route
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Welcome to MaintainX AI Backend"
    });
});

// Database Test
app.get("/api/db-test", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT current_database(), NOW()"
        );

        res.json({
            success: true,
            message: "PostgreSQL connected successfully",
            database: result.rows[0].current_database,
            time: result.rows[0].now
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

// Health Check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "MaintainX AI API is running"
    });
});

// Start Server
const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
    console.log(`MaintainX AI server running on port ${PORT}`);
});

