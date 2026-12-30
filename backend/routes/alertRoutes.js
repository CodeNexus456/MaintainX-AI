
const express = require("express");
const router = express.Router();

const protect = require("../middleware/auth");

const {
    getAlerts,
    getUnreadCount,
    markAlertRead,
    markAllAlertsRead,
    addAlert,
    updateAlert,
    deleteAlert
} = require("../controllers/alertController");

// All alert routes require login
router.use(protect);

// GET routes
router.get("/", getAlerts);
router.get("/unread-count", getUnreadCount);

// READ notification routes
router.patch("/read-all", markAllAlertsRead);
router.patch("/:id/read", markAlertRead);

// CRUD routes
router.post("/", addAlert);
router.put("/:id", updateAlert);
router.delete("/:id", deleteAlert);

module.exports = router;
