
// MaintainX AI - Shared frontend functionality

document.addEventListener("DOMContentLoaded", () => {
    const currentPage = window.location.pathname.split("/").pop();

    document.querySelectorAll(".nav-link").forEach(link => {
        const href = link.getAttribute("href");

        link.classList.toggle(
            "active",
            href === currentPage
        );
    });

    console.log("MaintainX AI frontend loaded");
});
