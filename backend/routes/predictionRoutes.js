
const express = require("express");
const router = express.Router();

const protect = require("../middleware/auth");

const {
    predictMachineFailure,
    getPredictionHistory
} = require("../controllers/predictionController");

// All prediction routes require login
router.use(protect);

// Generate ML prediction
router.post("/", predictMachineFailure);
router.get("/history", getPredictionHistory);

module.exports = router;
