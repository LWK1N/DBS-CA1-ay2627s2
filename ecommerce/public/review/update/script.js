// TODO: Implement the code for the review update functionality
let selectedReviewId = null;
let selectedRating = 0;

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
    if (
        !Number.isInteger(selectedReviewId) ||
        selectedReviewId <= 0
    ) {
        showMessage("Please select a valid review from My Reviews.", "error");
        return;
    }

    // Handle star rating
    const stars = document.querySelectorAll(".star");

    stars.forEach(star => {
        star.addEventListener("click", () => {
            selectedRating = Number(star.dataset.value);
            updateStars();
        });
    });

    // Handle form submission
    document.getElementById("reviewForm")
        .addEventListener("submit", updateReview);

    // Load selected review
    loadReview();
});

// Load Selected Review
async function loadReview() {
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

        // Find selected review
        const review = data.reviews.find(
            r => Number(r.reviewId) === selectedReviewId
        );

        // Check whether review belongs to member
        if (!review) {
            showMessage("Review does not exist or does not belong to you.", "error");
            return;
        };

        // Display product name
        document.getElementById("productName").value = review.productName;

        // Display existing rating
        selectedRating = Number(review.rating);

        updateStars();

        // Display existing review content
        document.getElementById("reviewText").value = review.reviewText;

        // Enable editing adter rview is loaded
        document.getElementById("reviewFields").disabled = false;

        document.getElementById("updateButton").disabled = false;
    } catch (error) {
        console.error(error);
        showMessage("Failed to load review.", "error");
    }
}

// Update Star Rating
function updateStars() {
    const stars = document.querySelectorAll(".star");

    stars.forEach(star => {
        const value = Number(star.dataset.value);

        star.classList.toggle(
            "active",
            value <= selectedRating
        );

        star.setAttribute(
            "aria-pressed",
            String(value === selectedRating)
        );
    });

    document.getElementById("ratingText").textContent =
        selectedRating === 0
            ? "Select a star rating."
            : `${selectedRating} out of 5 stars`;
}

// Update Review
async function updateReview(event) {
    event.preventDefault();

    const token = localStorage.getItem("token");
    const reviewText = document.getElementById("reviewText").value.trim();
    const updateButton = document.getElementById("updateButton");
    const  reviewFields = document.getElementById("reviewFields");

    // Basic frontend validation
    if (
        !Number.isInteger(selectedRating) ||
        selectedRating < 1 ||
        selectedRating > 5 ||
        !reviewText
    ) {
        showMessage("Please select a rating and enter your review.", "error");
        return;
    }

    // Prevent repeated requests
    updateButton.disabled = true;
    reviewFields.disabled = true;
    updateButton.textContent = "Saving...";

    try {
        const response = await fetch(
            `/api/review/update/${selectedReviewId}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    rating: selectedRating,
                    reviewText: reviewText
                })
            }
        );

        const data = await response.json();

        if(!response.ok || !data.success) {
            showMessage(data.message || "Failed to update review.", "error");

            updateButton.disabled = false;
            reviewFields.disabled = false;
            updateButton.textContent = "Save Changes";

            return;
        }

        showMessage(data.message || "Review updated successfully.", "success");

        updateButton.textContent = "Saved";

        // Redirect back to My Reviews
        setTimeout(() => {
            window.location.href = "/review/retrieve/all";
        }, 1200);
    } catch (error) {
        console.error(error);
        showMessage("An unexpected error occured.", "error");

        updateButton.disabled = false;
        reviewFileds.disabled = false;
        updateButton.textContent = "Save Changes";
    }
}

// Display Message
function showMessage(text, type) {
    const message = document.getElementById("message");

    message.textContent = text;
    message.className = `message ${type}`;
}