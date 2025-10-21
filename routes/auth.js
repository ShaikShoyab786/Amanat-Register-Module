import express from "express";
import {
  login,
  register,
  sendOTP,
  verifyOTP,
  forgotPassword,
  resetPassword,
  verifyResetOTP
} from "../controllers/authController.js";

const router = express.Router();

// Render pages
router.get("/login", (req, res) => res.render("login.ejs"));
router.get("/register", (req, res) => res.render("register.ejs"));
router.get("/forgot-password", (req, res) => res.render("forgot-password.ejs"));

// Actions
router.post("/login", login);
router.post("/register", register);
router.post("/send-otp", sendOTP);
router.post("/verify-otp", verifyOTP);
router.post("/send-reset-otp", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/verify-reset-otp", verifyResetOTP);

export default router;