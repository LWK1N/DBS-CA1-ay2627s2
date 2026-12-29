// TODO: Implement the code to delete a review and its associated comments

// Store the ID of the review selected for deletion.
let selectedReviewId = null;

document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "/auth/login";
        return;
    }

    // Retrieve the selected review ID from the URL query parameters.
    const params = new URLSearchParams(window.location.search);

    selectedReviewId = Number(params.get("id"));

    // Reject missing, non-integer or invalid review IDs
    // before requesting review information.
    if (!Number.isInteger(selectedReviewId) || selectedReviewId <= 0) {
        showMessage("Please select a valid review from My Reviews.", "error");
        return;
    }

    // Load selected review
    loadReviews();

    // Handle delete button
    document.getElementById("deleteButton")
        .addEventListener("click", deleteReview);
});

// Load Selected Review
// Retrieve the authenticated member's reviews and locate
// the selected review before allowing deletion.
async function loadReviews() {
    const token = localStorage.getItem("token");

    try {
        // Request the member's own reviews using the JWT token.
        const response = await fetch(
            "/api/review/retrieve/all",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            showMessage(data.message || "Failed to retrieve review.", "error");
            return;
        }

        // Find the review matching the ID supplied in the URL.
        const review = data.reviews.find(
            r => Number(r.reviewId) === selectedReviewId
        );

        // Prevent access to reviews that do not exist or
        // do not belong to the authenticated member.
        if (!review) {
            showMessage("Review does not exist or does not belong to you.", "error");
            return;
        }

        // Display the selected review information so the member
        // can verify the review before confirming deletion.
        document.getElementById("productName").textContent = review.productName;
        document.getElementById("reviewRating").textContent =
            "★".repeat(review.rating) +
            "☆".repeat(5 - review.rating);

        document.getElementById("reviewText").textContent = review.reviewText;

        document.getElementById("reviewDate").textContent =
            `Last updated: ${formatDate(review.updatedAt)}`;

        // Enable deletion only after the selected review
        // has been successfully retrieved and verified.
        document.getElementById("deleteButton").disabled = false;
    } catch (error) {
        console.error(error);
        showMessage("Failed to load review.", "error");
    }
}

// Delete Review
// Send an authenticated DELETE request for the selected review.
// The database procedure validates ownership and removes
// associated comments through cascade deletion.
async function deleteReview() {
    const token = localStorage.getItem("token");
    const deleteButton = document.getElementById("deleteButton");

    // Prevent duplicate deletion requests while processing.
    deleteButton.disabled = true;
    deleteButton.textContent = "Deleting...";

    try {
        // Send the selected review ID to the backend through
        // the URL parameter together with the authentication token.
        const response = await fetch(
            `/api/review/delete/${selectedReviewId}`,
            {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        // Display the error returned by the backend and
        // re-enable the button to allow another attempt.
        if (!response.ok || !data.success) {
            showMessage(data.message || "Failed to delete review.", "error");

            deleteButton.disabled = false;
            deleteButton.textContent = "Delete Review";

            return;
        }

        // Display confirmation after the review has been deleted.
        showMessage("Review deleted successfully.", "success");

        deleteButton.textContent = "Deleted";

        // Allow the member to read the success message
        // before redirecting to the My Reviews page.
        setTimeout(() => {
            window.location.href = "/review/retrieve/all";
        }, 1200);
    } catch (error) {
        console.error(error);
        showMessage("An unexpected error occurred.", "error");

        deleteButton.disabled = false;
        deleteButton.textContent = "Delete Review";
    }
}

// Validate and format the review timestamp for display.
// Return a fallback message if the timestamp is unavailable.
function formatDate(dateString) {
    if (!dateString) {
        return "Unavailable";
    }

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
        return "Unavailable"
    }

    return date.toLocaleDateString("en-SG", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

// Display success or error feedback using plain text
// and apply the corresponding message style.
function showMessage(text, type) {
    const message = document.getElementById("message");

    message.textContent = text;
    message.className = `message ${type}`;
}