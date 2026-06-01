const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");

/* ================= PAGES ================= */
router.get("/login", (req, res) => {
  res.render("login");
});

router.get("/register", (req, res) => {
  res.render("register");
});

router.get("/reset-password", (req, res) => {
  res.render("reset-password");
});

/* ================= ACTIONS ================= */
router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/reset-password", authController.resetPassword);

module.exports = router;