document.addEventListener("DOMContentLoaded", async () => {
    try {
        // Load Navbar
        await loadComponent(
            "navbar-container",
            "/components/navbar.html"
        );

        // Load Footer
        await loadComponent(
            "footer-container",
            "/components/footer.html"
        );

        // Display username
        const username = localStorage.getItem("username") || "User";

        const navUsername = document.getElementById("navUsername");

        if (navUsername) {
            navUsername.textContent = username;
        }

        // Logout functionality
        const logoutBtn = document.getElementById("logoutBtn");

        if (logoutBtn) {
            logoutBtn.addEventListener("click", () => {
                localStorage.clear();
                window.location.href = "/auth/login";
            });
        }

        // Highlight the current page
        document.querySelectorAll(".nav-link").forEach(link => {
            const currentPath = window.location.pathname.replace(/\/$/, "");
            const linkPath = new URL(link.href).pathname.replace(/\/$/, "");

            if (currentPath === linkPath) {
                link.classList.add("active");
            }
        });
    } catch (error) {
        console.error("Error loading components:", error);
    }
});

// Reusable function to load HTML components
async function loadComponent(elementId, filePath) {
    const container = document.getElementById(elementId);

    if (!container) {
        return;
    }

    const response = await fetch(filePath);

    if (!response.ok) {
        throw new Error(`Failed to load ${filePath}`);
    }

    container.innerHTML = await response.text();
}