
const API_URL = `${window.API_BASE_URL}/auth`;

// MESSAGE FUNCTION
function showMessage(message, type = "success") {
    const messageBox = document.getElementById("authMessage");

    if (!messageBox) return;

    messageBox.textContent = message;
    messageBox.className = `auth-message ${type}`;
}

// EMAIL VALIDATION
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// API REQUEST FUNCTION
async function authApiRequest(endpoint, data) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Something went wrong");
    }

    return result;
}

// LOGIN
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        if (!isValidEmail(email)) {
            return showMessage("Please enter a valid email address.", "error");
        }

        if (!password) {
            return showMessage("Please enter your password.", "error");
        }

        const button = loginForm.querySelector('button[type="submit"]');

        try {
            if (button) button.disabled = true;

            showMessage("Logging in...", "success");

            const result = await authApiRequest("/login", {
                email,
                password
            });

            showMessage(result.message, "success");

            setTimeout(() => {
                window.location.href = "index.html";
            }, 800);

        } catch (error) {
            showMessage(error.message, "error");

        } finally {
            if (button) button.disabled = false;
        }
    });
}

// SIGNUP
const signupForm = document.getElementById("signupForm");

if (signupForm) {
    signupForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        if (name.length < 2) {
            return showMessage("Please enter your full name.", "error");
        }

        if (!isValidEmail(email)) {
            return showMessage("Please enter a valid email address.", "error");
        }

        if (password.length < 8) {
            return showMessage("Password must contain at least 8 characters.", "error");
        }

        if (password !== confirmPassword) {
            return showMessage("Passwords do not match.", "error");
        }

        const button = signupForm.querySelector('button[type="submit"]');

        try {
            if (button) button.disabled = true;

            showMessage("Creating your account...", "success");

            const result = await authApiRequest("/signup", {
                name,
                email,
                password
            });

            showMessage(result.message, "success");

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1200);

        } catch (error) {
            showMessage(error.message, "error");

        } finally {
            if (button) button.disabled = false;
        }
    });
}

// FORGOT PASSWORD
const forgotForm = document.getElementById("forgotForm");

if (forgotForm) {
    forgotForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();

        if (!isValidEmail(email)) {
            return showMessage("Please enter a valid email address.", "error");
        }

        showMessage(
            "Password reset OTP feature will be connected in the next phase.",
            "success"
        );
    });
}

// RESET PASSWORD
const resetForm = document.getElementById("resetForm");

if (resetForm) {
    resetForm.addEventListener("submit", function (event) {
        event.preventDefault();

        showMessage(
            "Password reset feature will be connected in the next phase.",
            "success"
        );
    });
}
