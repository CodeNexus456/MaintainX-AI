
const express = require("express");
const router = express.Router();

const protect = require("../middleware/auth");

const {
    addSensorReading,
    getSensorReadings
} = require("../controllers/sensorController");

// Protect all sensor routes
router.use(protect);

// Save sensor reading
router.post("/", addSensorReading);

// Get sensor history
router.get("/", getSensorReadings);

module.exports = router;
