import bcrypt from "bcrypt";
import nodemailer from "nodemailer";
import { db } from "../models/db.js";

const saltRounds = 10;
const otpStore = {};
const otpVerified= {};

export const login = async (req, res) => {
  const { email, password, rememberMe } = req.body;

  try {
      const result = await db.query("SELECT * FROM users WHERE email = $1", [email]);
  
      if (result.rows.length === 0) {
      req.flash("error_msg", "❌ Email not found.");
      return res.redirect("/login"); // flash will appear on login page
    }
  
      const user = result.rows[0];
      const passwordMatch = await bcrypt.compare(password, user.password);
  
      if (!passwordMatch) {
        req.flash("error_msg", "❌ Incorrect password.");
        return res.redirect("/login");
      }
       // ✅ Normalize membership_id (avoid '0', '0.0', empty string)
    let mid = user.membership_id;
    if (mid !== null && mid !== undefined) {
      mid = String(mid).trim();
      if (mid === "" || /^0+(\.0+)?$/.test(mid)) {
        mid = null; // treat junk values as no membership
      }
    } else {
      mid = null;
    }
  
      // ✅ Login success
      req.session.user = {
        id: user.id,
        name: user.first_name,
        email: user.email,
        membership_id: user.membership_id 
      };
  
      // ✅ Extend session if "Remember Me" checked
      if (rememberMe) {
        req.session.cookie.maxAge = 1000 * 60 * 60 * 24 * 7; // 7 days
      } else {
        req.session.cookie.expires = false; // session expires on browser close
      }
  
      res.redirect("/user-dashboard"); // or any page after login
    } catch (error) {
      console.error("Login Error:", error);
      req.flash("error_msg", "❌ Internal error. Try again.");
      res.redirect("/login");
    }
};

// ✅ Register Controller
export const register = async (req, res) => {
  const { first_name, last_name, email, phone, password, branch_name } = req.body;

  // Strong password regex
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
  if (!passwordRegex.test(password)) {
    return res.send(
      "Password must be at least 8 characters long and include: " +
      "1 uppercase, 1 lowercase, 1 digit, 1 special character."
    );
  }

  try {
    const existingUser = await db.query("SELECT * FROM users WHERE email = $1", [email]);
    if (existingUser.rows.length > 0) {
      return res.send("This email is already registered. Please use another email.");
    }

    const hashedPassword = await bcrypt.hash(password, saltRounds);

    await db.query(
      "INSERT INTO users (first_name, last_name, email, password, phone_number, branch_name) VALUES ($1, $2, $3, $4, $5, $6)",
      [first_name, last_name, email, hashedPassword, phone, branch_name]
    );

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
    res.redirect("/login");
  } catch (err) {
    console.error("Register Error:", err);
    res.send("Error registering user.");
  }
};

// ✅ Send OTP Controller
export const sendOTP = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).send("Email is required.");

  const otp = Math.floor(1000 + Math.random() * 9000).toString();
  otpStore[email] = { otp, timestamp: Date.now() };

  console.log(`Generated OTP for ${email}: ${otp}`);

  const transporter = nodemailer.createTransport({
    service: "gmail",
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
};


// ✅ Verify OTP Controller
export const verifyOTP = (req, res) => {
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
  const maxAge = 2 * 60 * 1000;

  if (otpAge > maxAge) {
    delete otpStore[email];
    return res.status(400).json({ success: false, message: "OTP expired" });
  }

  if (storedData.otp === otp) {
    delete otpStore[email];
    return res.status(200).json({ success: true });
  } else {
    return res.status(401).json({ success: false, message: "Invalid OTP" });
  }
};

export const forgotPassword = async (req, res) => {
  const { email } = req.body;

  try {
    // Check if email exists
    const result = await db.query("SELECT * FROM users WHERE email = $1", [email]);
    if (result.rows.length === 0) {
      req.flash("error_msg", "❌ Email not found.");
      return res.redirect("/forgot-password");
    }

    // Generate OTP
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    otpStore[email] = { otp, timestamp: Date.now() };

    // Send OTP via email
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
      subject: "Reset Password - OTP for Amanat",
      html: `<h3>Your OTP for resetting the amanat password is: <span style="color:gold">${otp}</span></h3>`,
    };

    await transporter.sendMail(mailOptions);

    // Render OTP page
    res.render("reset-password.ejs", { email }); // Show OTP & new password form
  } catch (err) {
    console.error("Forgot Password Error:", err);
    res.send("Internal error. Try again.");
  }
};

export const resetPassword = async (req, res) => {
  const { email, newPassword } = req.body;

  if (!otpVerified[email]) {
    return res.render("reset-password.ejs", { email, otpVerified: false, error_msg: "❌ OTP not verified or session expired" });
  }

  try {
    const existing = await db.query("SELECT password FROM users WHERE email = $1", [email]);

    if (existing.rows.length === 0) {
      return res.render("reset-password.ejs", { email, otpVerified: false, error_msg: "❌ User not found." });
    }

    const oldHash = existing.rows[0].password;
    const same = await bcrypt.compare(newPassword, oldHash);

    if (same) {
      return res.render("reset-password.ejs", { email, otpVerified: true, error_msg: "❌ This password already exists. Please choose a different one." });
    }

    const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
    if (!strongRegex.test(newPassword)) {
      return res.render("reset-password.ejs", { email, otpVerified: true, error_msg: "❌ Weak password. Please use a strong password." });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await db.query("UPDATE users SET password = $1 WHERE email = $2", [hashed, email]);

    delete otpStore[email];
    delete otpVerified[email];

    // ✅ Mail bhejna yaha
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.OTP_EMAIL,
        pass: process.env.OTP_PASS,
      },
    });

    const mailOptions = {
      from: '"Amanat Support" <yourgmail@gmail.com>',
      to: email,
      subject: "✅ Your Amanat Password Has Been Updated",
      html: `
        <p>Hi,</p>
        <p>Your Amanat account password has been successfully updated.</p>
        <p>Click below to login to your account:</p>
        <a href="http://localhost:3000/login" style="color: green; font-weight: bold;">🔐 Access Your Account</a>
        <p>If you did not perform this action, please contact Amanat support immediately.</p>
        <br>
        <p>— Amanat Support Team</p>
      `,
    };

    transporter.sendMail(mailOptions, (err, info) => {
      if (err) console.error("Email send error:", err);
      else console.log("Password update email sent:", info.response);
    });

    // ✅ Page render karna last me
    return res.render("reset-password.ejs", { 
      email, 
      otpVerified: true, 
      success_msg: `✅ Password updated successfully.<br><br><a href="/login" style="color: green; font-weight: bold;">🔐 Click here to Login</a>` 
    });

  } catch (err) {
    console.error("Password update error:", err);
    return res.render("reset-password.ejs", { email, otpVerified: true, error_msg: "❌ Error updating password." });
  }
};



export const verifyResetOTP = (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return res.status(400).json({ success: false, message: "Missing email or OTP" });
  }

  const storedData = otpStore[email];

  if (!storedData) {
    return res.status(400).json({ success: false, message: "No OTP found or it has expired" });
  }

  const now = Date.now();
  const otpAge = now - storedData.timestamp;
  const maxAge = 2 * 60 * 1000;

  if (otpAge > maxAge) {
    delete otpStore[email];
    return res.status(400).json({ success: false, message: "OTP expired" });
  }

  if (storedData.otp === otp) {
    otpVerified[email] = true; // ✅ Save verification status
    return res.status(200).json({ success: true });
  } else {
    return res.status(401).json({ success: false, message: "Invalid OTP" });
  }
};




