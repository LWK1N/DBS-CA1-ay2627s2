document.addEventListener("DOMContentLoaded", async () => {
    try {
        // Load Navbar
        await loadComponent(
            "navbar-container",
            "/component/navbar.html"
        );

        // Load Footer
        await loadComponent(
            "footer-container",
            "/component/footer.html"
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

// Reusable Notification
function showNotification(message, type = "success") {
    const existing = document.getElementById("appNotification");

    if (existing) {
        existing.remove();
    }

    const notification = document.createElement("div");

    notification.id = "appNotification";
    notification.className = `app-notification ${type === "error" ? "error" : "success"}`;

    notification.setAttribute(
        "role",
        type === "error" ? "alert" : "status"
    );

    const content = document.createElement("div");

    const title = document.createElement("strong");
    title.textContent = type === "error" ? "Error" : "Success";

    const description = document.createElement("p");
    description.textContent = message;

    content.appendChild(title);
    content.appendChild(description);

    const closeBtn = document.createElement("button");
    closeBtn.textContent = "x";
    closeBtn.className = "notification-close";
    closeBtn.setAttribute("aria-label", "Close notification");

    closeBtn.addEventListener("click", () => {
        notification.remove();
    });

    notification.appendChild(content);
    notification.appendChild(closeBtn);

    document.body.appendChild(notification);

    // Automatically close after 5 seconds
    setTimeout(() => {
        notification.remove();
    }, 5000);
}

// Reusable Delete Confirmation
function showDeleteConfirmation(title, message) {
    return new Promise((resolve) => {
        const dialog = document.createElement("dialog");
        dialog.className = "delete-dialog";

        dialog.innerHTML = `
            <form method="dialog">
                <div class="delete-icon">!</div>
                <h2 class="delete-title"></h2>
                <p class="delete-message"></p>
                
                <div class="delete-actions">
                    <button class="delete-cancel"
                            value="cancel" autofocus>
                        Cancel
                    </button>
                    
                    <button class="delete-confirm"
                            value="confirm">
                        Delete
                    </button>
                </div>
            </form>
        `;

        dialog.querySelector(".delete-title").textContent = title;
        dialog.querySelector(".delete-message").textContent = message;

        dialog.setAttribute("aria-label", title);

        document.body.appendChild(dialog);

        dialog.addEventListener("close", () => {
            const confirmed = dialog.returnValue === "confirm";

            dialog.remove();
            resolve(confirmed);
        }, {once: true});

        dialog.showModal();
    });
}