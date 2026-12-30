
(async function protectPage() {
    try {
        const user = await getCurrentUser();

        if (!user) {
            window.location.replace("login.html");
        }

    } catch (error) {
        window.location.replace("login.html");
    }
})();
