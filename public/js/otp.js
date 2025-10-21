document.addEventListener("DOMContentLoaded", function () {
  const sendOtpBtn = document.getElementById("sendOtpBtn");
  const otpField = document.getElementById("otpField");
  const otpInput = document.getElementById("otpInput");
  const otpError = document.getElementById("otpError");
  const verifyOtpBtn = document.getElementById("verifyOtpBtn");
  const otpBtnText = document.getElementById("otpBtnText");
  const otpSpinner = document.getElementById("otpSpinner");
  const otpTimer = document.getElementById("otpTimer");
  const resendOtpBtn = document.getElementById("resendOtpBtn");

  const passwordFields = document.getElementById("passwordFields");
  const finalRegisterBtn = document.getElementById("finalRegisterBtn");
  const passwordInput = document.getElementById("password");
  const confirmPasswordInput = document.getElementById("confirmPassword");

  let otpCountdown;
  let timeLeft = 120;

  function startOtpTimer() {
    otpTimer.style.display = "block";
    resendOtpBtn.style.display = "none";
    timeLeft = 120;

    otpTimer.textContent = `OTP expires in 2:00`;

    otpCountdown = setInterval(() => {
      timeLeft--;

      const minutes = Math.floor(timeLeft / 60);
      const seconds = timeLeft % 60;
      otpTimer.textContent = `OTP expires in ${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;

      if (timeLeft <= 0) {
        clearInterval(otpCountdown);
        otpTimer.textContent = "OTP expired ❌";
        resendOtpBtn.style.display = "inline";
        verifyOtpBtn.disabled = true;
      }
    }, 1000);
  }

  function resetOtpUI() {
    otpInput.value = "";
    otpError.textContent = "";
    otpField.style.display = "block";
    verifyOtpBtn.style.display = "inline-block";
    verifyOtpBtn.disabled = false;
    resendOtpBtn.style.display = "none";
    startOtpTimer();
  }

  // ✅ Send OTP
  if (sendOtpBtn) {
    sendOtpBtn.addEventListener("click", () => {
      const emailInput = document.getElementById("email");
      const email = emailInput.value.trim();

      if (!email) {
        alert("Please enter your email first.");
        return;
      }

      sendOtpBtn.disabled = true;
      sendOtpBtn.innerText = "Sending...";

      fetch("/send-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: email }),
      })
        .then((response) => {
          if (!response.ok) throw new Error("Failed to send OTP");
          return response.text();
        })
        .then(() => {
          alert("OTP sent to your email ✅");
          resetOtpUI();
        })
        .catch((error) => {
          console.error("Error sending OTP:", error);
          alert("Failed to send OTP ❌");
        })
        .finally(() => {
          sendOtpBtn.disabled = false;
          sendOtpBtn.innerText = "Send OTP";
        });
    });
  }

  // ✅ Verify OTP
  if (verifyOtpBtn) {
    verifyOtpBtn.addEventListener("click", () => {
      otpError.textContent = "";
      const enteredOtp = otpInput.value.trim();
      const email = document.getElementById("email").value.trim();

      if (!enteredOtp) {
        otpError.textContent = "Please enter the OTP.";
        return;
      }

      verifyOtpBtn.disabled = true;
      otpBtnText.textContent = "Verifying...";
      otpSpinner.classList.remove("d-none");

      fetch("/verify-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, otp: enteredOtp }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            alert("OTP Verified ✅");
            passwordFields.style.display = "block";
            finalRegisterBtn.style.display = "block";
            clearInterval(otpCountdown);
            otpTimer.style.display = "none";
            resendOtpBtn.style.display = "none";
            verifyOtpBtn.disabled = true;
          } else {
            otpError.textContent = data.message || "Invalid OTP.";
            verifyOtpBtn.disabled = false;
          }
        })
        .catch((err) => {
          console.error("Error verifying OTP:", err);
          otpError.textContent = "Something went wrong.";
          verifyOtpBtn.disabled = false;
        })
        .finally(() => {
          otpBtnText.textContent = "Verify OTP";
          otpSpinner.classList.add("d-none");
        });
    });
  }

  // ✅ Resend OTP
  if (resendOtpBtn) {
    resendOtpBtn.addEventListener("click", () => {
      document.getElementById("sendOtpBtn").click(); // Reuse existing logic
    });
  }

  // ✅ Final Password Check
if (finalRegisterBtn) {
  finalRegisterBtn.addEventListener("click", (e) => {
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;

    if (!password || !confirmPassword) {
      e.preventDefault();
      alert("Please enter and confirm your password.");
      return;
    }

    if (!passwordRegex.test(password)) {
      e.preventDefault();
      alert(
        "Password must be at least 8 characters long and include:\n" +
        "- At least one uppercase letter\n" +
        "- At least one lowercase letter\n" +
        "- At least one digit\n" +
        "- At least one special character"
      );
      return;
    }

    if (password !== confirmPassword) {
      e.preventDefault();
      alert("Passwords do not match. Please check.");
      return;
    }
  });
}

});
