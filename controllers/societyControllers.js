// controllers/societyControllers.js

export const renderKhidmatVJA = (req, res) => {
  const user = req.session.user;

  if (!user) {
    return res.redirect("/login");
  }

  res.render("khidmat_vja", { user });
};
