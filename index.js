// index.js
import express from "express";
import session from "express-session";
import flash from "connect-flash"
import bodyParser from "body-parser";
import env from "dotenv";
import authRoutes from "./routes/auth.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import societyRoutes from "./routes/societyRoutes.js";

env.config();

const app = express();
const port = 3000;

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static("public"));
app.use(flash());

app.use(
  session({
    secret: "amanatSecret",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 },
  })
);

app.use((req, res, next) => {
  const errorFlash = req.flash("error_msg");
  const successFlash = req.flash("success_msg");

  res.locals.error_msg = errorFlash.length > 0 ? errorFlash[0] : null;
  res.locals.success_msg = successFlash.length > 0 ? successFlash[0] : null;

  next();
});


// View engine
app.set("view engine", "ejs");

// Routes
app.use("/", authRoutes);
app.use("/", dashboardRoutes);
app.use("/", societyRoutes);

app.get("/home", (req, res) => res.render("home.ejs"));

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
