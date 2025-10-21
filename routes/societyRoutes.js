import express from "express";
import { ensureLoggedIn } from "../middleware/authMiddleware.js";
import { renderKhidmatVJA } from "../controllers/societyControllers.js";

const router = express.Router();

// Vijayawada branch page
router.get("/khidmat-vja", ensureLoggedIn, renderKhidmatVJA);

export default router;
