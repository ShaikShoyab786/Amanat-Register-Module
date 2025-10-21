// middleware/authMiddleware.js

// ✅ Check if user is logged in
export const ensureLoggedIn = (req, res, next) => {
  if (!req.session.user) {
    return res.redirect("/login");
  }
  next();
};

// ✅ Check if user has membership_id (account opened)
export const ensureMembership = (req, res, next) => {
  const user = req.session.user;
  if (!user.membership_id) {
    req.flash("error_msg", "Please open a society account first to access this feature.");
    return res.redirect("/user-dashboard");
  }
  next();
};
