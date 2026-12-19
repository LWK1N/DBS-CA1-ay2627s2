// TODO: Implement the necessary code to retrieve and
// display all reviews for a product, along with their comments.
document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "/auth/login";
        return;
    }
    
    // Load member's reviews
    loadReviews();
});

// Load Reviews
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
            showMessage(data.message || "Failed to retrieve reviews.", "error");
            return;
        }

        renderReviews(data.reviews);
    } catch (error) {
        console.error(error);
        showMessage("Failed to load reviews.", "error");
    }
}

// Render Reviews
function renderReviews(reviews) {
    const reviewList = document.getElementById("reviewList");
    const reviewCount = document.getElementById("reviewCount");

    // Display number of reviews
    reviewCount.textContent = `Showing ${reviews.length} review${reviews.length === 1 ? "" : "s"}`;

    // Clear previous reviws
    reviewList.replaceChildren();

    // Check whether the member has reviews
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

    // Display each review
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

        // Rating stars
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

        // Review content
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

        // Edit button
        const editButton = document.createElement("button");
        editButton.className = "btn-edit";
        editButton.textContent = "Edit";
        
        editButton.addEventListener("click", () => {
            window.location.href = `/review/update?id=${review.reviewId}`;
        });

        // Delete button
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

        // Add review card to the list
        reviewList.appendChild(card);
        });
}

// Format Date
function formatDate(dateString) {
    if (!dateString) {
        return "Unvailable";
    }

    const  date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
        return "Unvailable";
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

    document.getElementById("reviewCount").textContent =
        "Unable to load reviews";
}