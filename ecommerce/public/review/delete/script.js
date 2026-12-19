// TODO: Implement the code to delete a review and its associated comments

let selectedReviewId = null;
document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "/auth/login";
        return;
    }

    // Retrieve review ID from URL
    const params = new URLSearchParams(window.location.search);

    selectedReviewId = Number(params.get("id"));

    // Validate review ID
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
async function loadReviews() {
    const token = localStorage.getItem("token");

    try {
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

        // Find selected review from member's reviews
        const review = data.reviews.find(
            r => Number(r.reviewId) === selectedReviewId
        );

        // Review does not exist or belongs to another member
        if (!review) {
            showMessage("Review does not exist or does not belong to you.", "error");
            return;
        }

        // Display review details
        document.getElementById("productName").textContent = review.productName;
        document.getElementById("reviewRating").textContent =
            "★".repeat(review.rating) +
            "☆".repeat(5 - review.rating);

        document.getElementById("reviewText").textContent = review.reviewText;

        document.getElementById("reviewDate").textContent =
            `Last updated: ${formatDate(review.updatedAt)}`;

        // Enable delete button
        document.getElementById("deleteButton").disabled = false;
    } catch (error) {
        console.error(error);
        showMessage("Failed to load review.", "error");
    }
}

// Delete Review
async function deleteReview() {
    const token = localStorage.getItem("token");
    const deleteButton = document.getElementById("deleteButton");

    // Prevent repeated requests
    deleteButton.disabled = true;
    deleteButton.textContent = "Deleting...";

    try {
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

        if (!response.ok || !data.success) {
            showMessage(data.message || "Failed to delete review.", "error");

            deleteButton.disabled = false;
            deleteButton.textContent = "Delete Review";

            return;
        }

        showMessage("Review deleted successfully.", "success");

        deleteButton.textContent = "Deleted";

        // Redirect back to My Reviews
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

// Format Date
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

// Display Message
function showMessage(text, type) {
    const message = document.getElementById("message");

    message.textContent = text;
    message.className = `message ${type}`;
}