import { db } from "../models/db.js";
// controllers/dashboardController.js

export const renderUserDashboard = (req, res) => {
  const user = req.session.user;


  if (!user) {
    return res.redirect("/login"); // user not logged in
  }
  res.render("user_dashboard.ejs", { user });
};

// controllers/dashboardController.js

// Render Deposit Page
export const renderDepositPage = (req, res) => {
  const user = req.session.user;
  res.render("deposit", { user });
};

// Handle Deposit POST


export const handleDeposit = async (req, res) => {
  const { user } = req.session;

  // Guard: membership_id must be a meaningful non-zero string
  const mid = user?.membership_id ? String(user.membership_id).trim() : null;
  const invalidMID = !mid || /^0+(\.0+)?$/.test(mid);
  if (invalidMID) {
    req.flash("error_msg", "Please open a society account first to deposit.");
    return res.redirect("/user-dashboard"); // avoid loop back to /deposit
  }

  // Amount: parse & validate
  const raw = req.body.amount;
  let amount = parseFloat(raw);

  // normalize to 2 decimals (avoid floating surprises)
  if (!isNaN(amount)) amount = Math.round(amount * 100) / 100;

  // business rules: > 0, min & max caps (adjust as per society policy)
  const MIN = 1;          // e.g., ₹1 minimum
  const MAX = 1_000_000;  // e.g., ₹10 lakh per deposit (tune if needed)

  if (!amount || isNaN(amount) || amount < MIN || amount > MAX) {
    req.flash("error_msg", `Enter a valid amount between ₹${MIN} and ₹${MAX}.`);
    return res.redirect("/deposit");
  }

  try {
    // Atomic operation: INSERT txn + UPDATE balance
    await db.query("BEGIN");

    await db.query(
      `INSERT INTO transactions (membership_id, type, amount, created_at)
       VALUES ($1, $2, $3, NOW())`,
      [mid, "deposit", amount]
    );

    const upd = await db.query(
      `UPDATE users
         SET balance = COALESCE(balance, 0) + $1
       WHERE membership_id = $2`,
      [amount, mid]
    );

    if (upd.rowCount !== 1) {
      // if somehow user row missing for this membership_id
      throw new Error("Balance update failed: membership not found.");
    }

    await db.query("COMMIT");

    req.flash("success_msg", `₹${amount.toFixed(2)} deposited successfully!`);
    return res.redirect("/deposit"); // or '/history' if you prefer
  } catch (error) {
    await db.query("ROLLBACK").catch(() => {});
    console.error("Deposit Error:", error);
    req.flash("error_msg", "Something went wrong. Try again.");
    return res.redirect("/deposit");
  }
};

// Render Withdraw Page
export const renderWithdrawPage = (req, res) => {
  const user = req.session.user;
  res.render("withdraw", { user });
};

// Handle Withdraw POST
export const handleWithdraw = async (req, res) => {
  const { user } = req.session;

  // normalize membership_id
  const mid = user?.membership_id ? String(user.membership_id).trim() : null;
  if (!mid) {
    req.flash("error_msg", "Please open a society account first to withdraw.");
    return res.redirect("/user-dashboard");
  }

  // validate amount
  const raw = req.body.amount;
  let amount = parseFloat(raw);
  if (!isNaN(amount)) amount = Math.round(amount * 100) / 100;

  const MIN = 1;            // set per policy
  const MAX = 1_000_000;    // set per policy
  if (!amount || isNaN(amount) || amount < MIN || amount > MAX) {
    req.flash("error_msg", `Enter a valid amount between ₹${MIN} and ₹${MAX}.`);
    return res.redirect("/withdraw");
  }

  try {
    // Start atomic transaction
    await db.query("BEGIN");

    // Lock the user row to prevent race conditions
    const balRes = await db.query(
      "SELECT balance FROM users WHERE membership_id = $1 FOR UPDATE",
      [mid]
    );
    if (balRes.rowCount !== 1) {
      throw new Error("Membership not found for balance check.");
    }

    const currentBalance = parseFloat(balRes.rows[0].balance ?? 0);

    // Sufficient balance?
    if (amount > currentBalance) {
      await db.query("ROLLBACK");
      req.flash("error_msg", "Insufficient balance.");
      return res.redirect("/withdraw");
    }

    // Insert withdraw transaction
    await db.query(
      `INSERT INTO transactions (membership_id, type, amount, created_at)
       VALUES ($1, $2, $3, NOW())`,
      [mid, "withdraw", amount]
    );

    // Decrement balance
    const upd = await db.query(
      `UPDATE users
         SET balance = balance - $1
       WHERE membership_id = $2`,
      [amount, mid]
    );
    if (upd.rowCount !== 1) {
      throw new Error("Balance update failed during withdraw.");
    }

    await db.query("COMMIT");

    req.flash("success_msg", `₹${amount.toFixed(2)} withdrawn successfully.`);
    return res.redirect("/withdraw"); // or redirect to /history
  } catch (err) {
    await db.query("ROLLBACK").catch(() => {});
    console.error("Withdraw Error:", err);
    req.flash("error_msg", "Something went wrong. Try again.");
    return res.redirect("/withdraw");
  }
};

// ✅ Check Balance
export const renderBalancePage = async (req, res) => {
  const mid = req.session.user?.membership_id;
  // fresh fetch from DB (not session)
  const { rows } = await db.query(
    "SELECT COALESCE(balance,0) AS balance FROM users WHERE membership_id = $1",
    [mid]
  );
  const balance = rows.length ? rows[0].balance : 0;
  res.render("balance", { user: req.session.user, balance });
};

// ✅ History (last 20)
export const renderHistoryPage = async (req, res) => {
  const mid = req.session.user?.membership_id;
  const { rows } = await db.query(
    `SELECT type, amount, to_char(created_at,'YYYY-MM-DD HH24:MI') AS at
     FROM transactions
     WHERE membership_id = $1
     ORDER BY created_at DESC
     LIMIT 20`,
    [mid]
  );
  res.render("history", { user: req.session.user, transactions: rows });
};

