import express from "express";
import { renderUserDashboard,
         renderDepositPage,
         handleDeposit,
         renderWithdrawPage,
         handleWithdraw,
        renderBalancePage,
        renderHistoryPage } from "../controllers/dashboardController.js";
import { ensureLoggedIn, ensureMembership } from "../middleware/authMiddleware.js";


const router = express.Router();

router.get("/user-dashboard", renderUserDashboard); // For normal user

// Deposit Routes
router.get("/deposit", ensureLoggedIn,ensureMembership,  renderDepositPage);
router.post("/deposit", ensureLoggedIn,ensureMembership,  handleDeposit);

// Withdraw Routes
router.get("/withdraw", ensureLoggedIn, ensureMembership, renderWithdrawPage);
router.post("/withdraw", ensureLoggedIn, ensureMembership, handleWithdraw);

// History Routes
router.get("/balance",  ensureLoggedIn, ensureMembership, renderBalancePage);
router.get("/history",  ensureLoggedIn, ensureMembership, renderHistoryPage);


// Later:
// router.get("/bm-dashboard", renderBM);
// router.get("/fc-dashboard", renderFC);

export default router;