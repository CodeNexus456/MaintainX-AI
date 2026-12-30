
const API_BASE_URL = "http://127.0.0.1:5001/api";

// API REQUEST
async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "API request failed");
    }

    return result;
}

// GET LOGGED-IN USER
async function getCurrentUser() {
    return await apiRequest("/auth/me", {
        method: "GET"
    });
}

// CHECK AUTHENTICATION
async function checkAuth() {
    try {
        const result = await getCurrentUser();
        return result.user;
    } catch (error) {
        window.location.replace("login.html");
        return null;
    }
}

// LOGOUT
async function logoutUser() {
    try {
        const result = await apiRequest("/auth/logout", {
            method: "POST"
        });

        window.location.replace("login.html");

        return result;

    } catch (error) {
        console.error("Logout error:", error.message);
        alert("Unable to logout. Please try again.");
    }
}
