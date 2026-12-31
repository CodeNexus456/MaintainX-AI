window.API_BASE_URL =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
        ? "http://127.0.0.1:5001/api"
        : "https://maintainx-backend-sfhr.onrender.com/api";
