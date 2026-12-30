
const express = require("express");
const router = express.Router();

const protect = require("../middleware/auth");

const {
    getMachines,
    addMachine,
    updateMachine,
    deleteMachine
} = require("../controllers/machineController");

// All machine routes require login
router.use(protect);

router.get("/", getMachines);
router.post("/", addMachine);
router.put("/:id", updateMachine);
router.delete("/:id", deleteMachine);

module.exports = router;
