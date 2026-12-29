// TODO: Implement the code for the review update functionality

// Store the selected review ID and its current rating.
let selectedReviewId = null;
let selectedRating = 0;

document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "/auth/login";
        return;
    }

    // Retrieve the review ID from the URL query parameters.
    const params = new URLSearchParams(window.location.search);

    selectedReviewId = Number(params.get("id"));

    // Reject invalid review IDs before retrieving review information.
    if (
        !Number.isInteger(selectedReviewId) ||
        selectedReviewId <= 0
    ) {
        showMessage("Please select a valid review from My Reviews.", "error");
        return;
    }

    // Allow the member to select a new rating and update
    // the visual appearance of the star buttons.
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
// Retrieve the authenticated member's reviews and locate
// the selected review before allowing modifications.
async function loadReview() {
    const token = localStorage.getItem("token");

    try {
        // Retrieve the member's own reviews using the JWT token.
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

        // Prevent editing if the selected review does not exist
        // or does not belong to the authenticated member.
        if (!review) {
            showMessage("Review does not exist or does not belong to you.", "error");
            return;
        };

        // Display the original product name for reference.
        // The product associated with an existing review cannot be changed.
        document.getElementById("productName").value = review.productName;

        // Preselect the existing rating and update the star display.
        selectedRating = Number(review.rating);

        updateStars();

        // Populate the form with the existing review content.
        document.getElementById("reviewText").value = review.reviewText;

        // Enable the form and Save Changes button only after
        // the selected review has been successfully retrieved.
        document.getElementById("reviewFields").disabled = false;

        document.getElementById("updateButton").disabled = false;
    } catch (error) {
        console.error(error);
        showMessage("Failed to load review.", "error");
    }
}

// Update the star rating display according to the selected value
// and provide accessible feedback through aria-pressed.
function updateStars() {
    const stars = document.querySelectorAll(".star");

    stars.forEach(star => {
        const value = Number(star.dataset.value);

        // Highlight all stars up to the selected rating.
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
// Validate the updated rating and review content before
// submitting an authenticated PUT request to the backend.
async function updateReview(event) {

    // Prevent the default form submission from reloading the page.
    event.preventDefault();

    const token = localStorage.getItem("token");
    const reviewText = document.getElementById("reviewText").value.trim();
    const updateButton = document.getElementById("updateButton");
    const  reviewFields = document.getElementById("reviewFields");

    // Ensure the rating is an integer between 1 and 5
    // and the review content is not empty.
    if (
        !Number.isInteger(selectedRating) ||
        selectedRating < 1 ||
        selectedRating > 5 ||
        !reviewText
    ) {
        showMessage("Please select a rating and enter your review.", "error");
        return;
    }

    // Disable the form during submission to prevent duplicate
    // update requests and further changes while saving.
    updateButton.disabled = true;
    reviewFields.disabled = true;
    updateButton.textContent = "Saving...";

    try {
        // Send only the updated rating and review content.
        // The review ID identifies the record, while the JWT token
        // identifies the member requesting the update.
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

        // Display the database validation message if the update fails
        // and re-enable the form for correction.
        if(!response.ok || !data.success) {
            showMessage(data.message || "Failed to update review.", "error");

            updateButton.disabled = false;
            reviewFields.disabled = false;
            updateButton.textContent = "Save Changes";

            return;
        }

        // Display confirmation after the review has been updated.
        showMessage(data.message || "Review updated successfully.", "success");

        updateButton.textContent = "Saved";

        // Allow the member to read the success message before
        // returning to the My Reviews page.
        setTimeout(() => {
            window.location.href = "/review/retrieve/all";
        }, 1200);
    } catch (error) {
        console.error(error);
        showMessage("An unexpected error occured.", "error");

        updateButton.disabled = false;
        reviewFields.disabled = false;
        updateButton.textContent = "Save Changes";
    }
}

// Display success or error feedback using plain text
// and apply the corresponding message style.
function showMessage(text, type) {
    const message = document.getElementById("message");

    message.textContent = text;
    message.className = `message ${type}`;
}