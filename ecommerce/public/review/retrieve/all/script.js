// TODO: Implement the necessary code to retrieve and
// display all reviews for a product, along with their comments.

// Retrieve and display the authenticated member's own reviews.
// Allow the member to manage existing reviews through
// the edit and delete pages.
document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "/auth/login";
        return;
    }
    
    // Load member's reviews
    loadReviews();
});

// Retrieve Member Reviews
// Send an authenticated GET request to retrieve reviews
// belonging to the currently logged-in member.
async function loadReviews() {
    const token = localStorage.getItem("token");

    try {
        // Include the JWT token so the backend can identify the member
        // and retrieve only their own reviews.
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
            showMessage(data.message || "Failed to retrieve reviews.", "error");
            return;
        }

        // Pass the retrieved review records to the rendering function.
        renderReviews(data.reviews);
    } catch (error) {
        console.error(error);
        showMessage("Failed to load reviews.", "error");
    }
}

// Render Review Cards
// Display the member's reviews, ratings, content,
// last updated timestamps and management actions.
function renderReviews(reviews) {
    const reviewList = document.getElementById("reviewList");

    // Display the total number of reviews returned by the API.
    const reviewCount = document.getElementById("reviewCount");

    // Display number of reviews
    reviewCount.textContent = `Showing ${reviews.length} review${reviews.length === 1 ? "" : "s"}`;

    // Remove previously displayed reviews to prevent duplication.
    reviewList.replaceChildren();

    // Display an empty state when the member has not submitted
    // any product reviews.
    if (reviews.length === 0) {
        reviewList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📝</div>
                <h3>No reviews yet</h3>
                <p>You have not written any product reviews.</p>
                <a href="/product/retrieve" class="btn-create">
                    Browse Products
                </a>
            </div>
        `;

        return;
    }

    // Generate a review card dynamically for each retrieved review.
    reviews.forEach(review => {

        // Create review card
        const card = document.createElement("div");
        card.className = "review-card";

        // Product name
        const productName = document.createElement("h3");
        productName.className = "product-name";
        productName.textContent = review.productName;

        // Rating row
        const ratingRow = document.createElement("div");
        ratingRow.className = "rating-row";

        // Convert the numerical rating into a five-star visual display.
        const stars = document.createElement("span");
        stars.className = "review-stars";

        stars.textContent = 
            "★".repeat(review.rating) +
            "☆".repeat(5 - review.rating);

        // Rating value
        const ratingValue = document.createElement("span");
        ratingValue.className = "rating-value";
        ratingValue.textContent = `${review.rating}/5`;

        ratingRow.appendChild(stars);
        ratingRow.appendChild(ratingValue);

        // Display review content using textContent to prevent
        // user-submitted text from being interpreted as HTML.
        const content = document.createElement("p");
        content.className = "review-content";
        content.textContent = review.reviewText;

        // Last updated date
        const date = document.createElement("p");
        date.className = "review-date";

        date.textContent = `Last updated: ${formatDate(review.updatedAt)}`;

        // Action buttons
        const actions = document.createElement("div");
        actions.className = "review-actions";

        // Navigate to the update page with the selected review ID
        // passed through the URL query parameter.
        const editButton = document.createElement("button");
        editButton.className = "btn-edit";
        editButton.textContent = "Edit";
        
        editButton.addEventListener("click", () => {
            window.location.href = `/review/update?id=${review.reviewId}`;
        });

        // Navigate to the deletion confirmation page
        // using the selected review ID.
        const deleteButton = document.createElement("button");
        deleteButton.className = "btn-delete";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            window.location.href = `/review/delete?id=${review.reviewId}`;
        });

        actions.appendChild(editButton);
        actions.appendChild(deleteButton);

        // Append everything into review card
        card.appendChild(productName);
        card.appendChild(ratingRow);
        card.appendChild(content);
        card.appendChild(date);
        card.appendChild(actions);

        // Insert the completed review card into the review list.
        reviewList.appendChild(card);
        });
}

// Validate and format the review timestamp using
// Singapore date and time conventions.
// Return a fallback value if the timestamp is invalid.
function formatDate(dateString) {
    if (!dateString) {
        return "ailable";
    }

    const  date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
        return "Unavailable";
    }

    return date.toLocaleDateString("en-SG", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

// Display feedback when review retrieval fails
// and update the review count to indicate the error.
function showMessage(text, type) {
    const message = document.getElementById("message");

    message.textContent = text;
    message.className = `message ${type}`;

    document.getElementById("reviewCount").textContent =
        "Unable to load reviews";
}