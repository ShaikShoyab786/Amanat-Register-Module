import express from "express";
import bodyParser from "body-parser";
import pg from "pg";
import bcrypt from "bcrypt";
import passport from "passport";
import { Strategy } from "passport-local";
import GoogleStrategy from "passport-google-oauth2";
import session from "express-session";
import env from "dotenv";
import nodemailer from "nodemailer";


const app = express();
const port = 3000;
const saltRounds = 10;
const otpStore = {};
env.config();

// Session Config
app.use(
  session({
    secret: "amanatSecret", // you can store this in .env
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24, // 1 day
    },
  })
);

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static("public"));

const db = new pg.Client({
  user: process.env.PG_USER,
  host: process.env.PG_HOST,
  database: process.env.PG_DATABASE,
  password: process.env.PG_PASSWORD,
  port: process.env.PG_PORT,
});
db.connect();

app.get("/home", (req,res)=>{
    res.render("home.ejs");
});

app.get("/register", (req, res) => {
  res.render("register.ejs");
});

app.get("/login", (req,res)=>{
  res.render("login.ejs")
});

app.get("/user_dashboard", (req,res)=>{
  res.render("user_dashboard.ejs")
});


app.get("/forgot-password", (req, res) => {
  res.render("forgot-password.ejs");
});




app.post("/login", async (req, res) => {
  const { email, password, rememberMe } = req.body;

  try {
    const result = await db.query("SELECT * FROM users WHERE email = $1", [email]);

    if (result.rows.length === 0) {
      return res.send("⚠️ User not found. Please register first.");
    }

    const user = result.rows[0];
    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      return res.send("❌ Incorrect password.");
    }

    // ✅ Login success
    req.session.user = {
      id: user.id,
      name: user.first_name,
      email: user.email,
    };

    // ✅ Extend session if "Remember Me" checked
    if (rememberMe) {
      req.session.cookie.maxAge = 1000 * 60 * 60 * 24 * 7; // 7 days
    } else {
      req.session.cookie.expires = false; // session expires on browser close
    }

    res.redirect("/user_dashboard"); // or any page after login
  } catch (error) {
    console.error("Login Error:", error);
    res.send("Internal Server Error");
  }
});

app.post("/register", async (req, res) => {
  const { first_name, last_name, email, phone, password, branch_name } = req.body;

  try {
    // Check if email already exists
    const existingUser = await db.query("SELECT * FROM users WHERE email = $1", [email]);

    if (existingUser.rows.length > 0) {
      return res.send("This email is already registered. Please use another email.");
    }
    // Hash password
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Insert into DB
    await db.query(
      "INSERT INTO users (first_name, last_name, email, password, phone_number, branch_name) VALUES ($1, $2, $3, $4, $5, $6)",
      [first_name, last_name, email, hashedPassword, phone, branch_name]
    );
// ✉️ Send Welcome Email
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.OTP_EMAIL,
        pass: process.env.OTP_PASS,
      },
    });

    const mailOptions = {
      from: `"Amanat Support" <${process.env.OTP_EMAIL}>`,
      to: email,
      subject: `Welcome to Amanat, ${first_name}!`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:20px;border:1px solid #ddd;border-radius:10px;">
          <h2 style="background-color:#000;color:gold;padding:10px 20px;border-radius:10px 10px 0 0;">Welcome to Amanat</h2>
          <p>Hi <strong>${first_name}</strong>,</p>
          <p>Welcome to <strong>Amanat</strong> – the world’s most trusted digital microfinance platform built on Islamic principles. 🕌</p>

          <h4>🚀 Next Steps:</h4>
          <ul>
            <li>✔️ Update your profile with correct information</li>
            <li>🏦 Visit your nearest branch to activate your account</li>
            <li>📱 Download our mobile app for easy access</li>
          </ul>

          <p>We’re happy to have you onboard. May God bless your journey with us. 🤲</p>

          <hr style="margin:20px 0;" />

          <p style="font-size:14px;color:gray;">
            <a href="http://localhost:3000/docs/privacy_policy.txt">Privacy Policy</a> | 
            <a href="http://localhost:3000/docs/user_agreement.txt">User Agreement</a> | 
            <a href="#">Unsubscribe</a> | 
            <a href="#">Get Support</a>
          </p>

          <p style="text-align:center;margin-top:10px;">
            <a href="#"><img src="https://img.icons8.com/color/48/000000/facebook-new.png"/></a>
            <a href="#"><img src="https://img.icons8.com/color/48/000000/twitter.png"/></a>
            <a href="#"><img src="https://img.icons8.com/color/48/000000/instagram-new.png"/></a>
            <a href="#"><img src="https://img.icons8.com/color/48/000000/android-os.png"/></a>
            <a href="#"><img src="https://img.icons8.com/color/48/000000/mac-os.png"/></a>
          </p>

          <p style="text-align:center;font-size:12px;color:#aaa;">© ${new Date().getFullYear()} Amanat. All rights reserved.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);

    // Redirect or show success
    res.redirect("/login");
  } catch (err) {
    console.error(err);
    res.send("Error registering user.");
  }
});


app.post("/send-otp", async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).send("Email is required.");
  }

  const otp = Math.floor(1000 + Math.random() * 9000).toString(); // 4-digit OTP
  otpStore[email] = {
  otp,
  timestamp: Date.now()
};
 // Store OTP in memory

  // For now, console log for testing:
  console.log(`Generated OTP for ${email}: ${otp}`);

  // Set up Nodemailer transport
  const transporter = nodemailer.createTransport({
    service: "gmail", // or another email provider
    auth: {
      user: process.env.OTP_EMAIL,
      pass: process.env.OTP_PASS,
    },
  });

  const mailOptions = {
    from: process.env.OTP_EMAIL,
    to: email,
    subject: "Your OTP for Amanat Registration",
    html: `<h3>Your OTP is: <span style="color:gold">${otp}</span></h3>`,
  };

  try {
    await transporter.sendMail(mailOptions);
    res.status(200).send("OTP sent successfully.");
  } catch (error) {
    console.error("Error sending OTP:", error);
    res.status(500).send("Failed to send OTP.");
  }
});

app.post("/verify-otp", (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return res.status(400).json({ success: false, message: "Missing email or OTP" });
  }

  const storedData = otpStore[email];

  if (!storedData) {
    return res.status(400).json({ success: false, message: "No OTP found or expired" });
  }

  const now = Date.now();
  const otpAge = now - storedData.timestamp;
  const maxAge = 2 * 60 * 1000; // 2 minutes in milliseconds

  if (otpAge > maxAge) {
    delete otpStore[email];
    return res.status(400).json({ success: false, message: "OTP expired" });
  }

  if (storedData.otp === otp) {
    delete otpStore[email]; // clear after success
    return res.status(200).json({ success: true });
  } else {
    return res.status(401).json({ success: false, message: "Invalid OTP" });
  }
});



export const handleDeposit = async (req, res) => {
  const user = req.session.user;

  if (!user.membership_id) {
    req.flash("error_msg", "Please open a society account first to deposit.");
    return res.redirect("/deposit");
  }

  const { amount } = req.body;

  if (!amount || isNaN(amount) || amount <= 0) {
    req.flash("error_msg", "Enter a valid amount to deposit.");
    return res.redirect("/deposit");
  }

  try {
    // Insert deposit into transactions table
    await db.query(
      "INSERT INTO transactions (membership_id, type, amount, created_at) VALUES ($1, $2, $3, NOW())",
      [user.membership_id, "deposit", amount]
    );

    // Update balance in users table
    await db.query(
      "UPDATE users SET balance = balance + $1 WHERE membership_id = $2",
      [amount, user.membership_id]
    );

    req.flash("success_msg", `₹${amount} deposited successfully!`);
    res.redirect("/deposit");
  } catch (error) {
    console.error("Deposit Error:", error);
    req.flash("error_msg", "Something went wrong. Try again.");
    res.redirect("/deposit");
  }
};
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
