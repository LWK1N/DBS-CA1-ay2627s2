// Initialize shared website components once the page has loaded.
// Reuse the same navbar and footer across multiple pages
// to maintain a consistent layout and reduce duplicated HTML.
document.addEventListener("DOMContentLoaded", async () => {
    try {
        // Load reusable HTML components asynchronously from separate files.
        await loadComponent(
            "navbar-container",
            "/component/navbar.html"
        );

        await loadComponent(
            "footer-container",
            "/component/footer.html"
        );

        // Retrieve the logged-in username from localStorage
        // and display it in the shared navigation bar.
        const username = localStorage.getItem("username") || "User";

        const navUsername = document.getElementById("navUsername");

        if (navUsername) {
            navUsername.textContent = username;
        }

        // Clear locally stored authentication information
        // and redirect the member to the login page.
        const logoutBtn = document.getElementById("logoutBtn");

        if (logoutBtn) {
            logoutBtn.addEventListener("click", () => {
                localStorage.clear();
                window.location.href = "/auth/login";
            });
        }

        // Compare the current URL with each navigation link.
        // Remove trailing slashes to ensure consistent path comparison,
        // then highlight the active navigation item.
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

// Retrieve an external HTML component using the Fetch API
// and insert it into the specified page container.
async function loadComponent(elementId, filePath) {
    const container = document.getElementById(elementId);

    // Skip loading if the current page does not contain
    // the required component container.
    if (!container) {
        return;
    }

    const response = await fetch(filePath);

    // Handle unsuccessful component requests.
    if (!response.ok) {
        throw new Error(`Failed to load ${filePath}`);
    }

    // Insert the reusable HTML into the page.
    container.innerHTML = await response.text();
}

// Reusable Notification
// Display success or error feedback across different pages.
// Notifications can be closed manually or automatically
// dismissed after five seconds.
function showNotification(message, type = "success") {
    // Remove an existing notification to prevent overlapping messages.
    const existing = document.getElementById("appNotification");

    if (existing) {
        existing.remove();
    }

    const notification = document.createElement("div");

    notification.id = "appNotification";

    // Apply the appropriate visual style based on the notification type.
    notification.className = `app-notification ${type === "error" ? "error" : "success"}`;

    // Provide accessible feedback for assistive technologies.
// Errors use the alert role, while success messages use status.
    notification.setAttribute(
        "role",
        type === "error" ? "alert" : "status"
    );

    const content = document.createElement("div");

    const title = document.createElement("strong");
    title.textContent = type === "error" ? "Error" : "Success";

    const description = document.createElement("p");
    // Display the message as plain text rather than executable HTML.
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
// Display a modal dialog before performing a destructive action.
// Return a Promise that resolves to true when deletion is
// confirmed, or false when the user cancels.
function showDeleteConfirmation(title, message) {
    return new Promise((resolve) => {
        const dialog = document.createElement("dialog");
        dialog.className = "delete-dialog";

        // Create the confirmation dialog with Cancel and Delete buttons.
        // The dialog form returns the selected button value when closed.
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

        // Insert the supplied title and message using textContent
        // to avoid interpreting dynamic content as HTML.
        dialog.querySelector(".delete-title").textContent = title;
        dialog.querySelector(".delete-message").textContent = message;

        dialog.setAttribute("aria-label", title);

        document.body.appendChild(dialog);

        // Determine whether deletion was confirmed,
        // remove the temporary dialog and return the result.
        dialog.addEventListener("close", () => {
            const confirmed = dialog.returnValue === "confirm";

            dialog.remove();
            resolve(confirmed);
        }, {once: true});

        // Open the dialog as a modal to prevent interaction
        // with the underlying page until it is dismissed.
        dialog.showModal();
    });
}