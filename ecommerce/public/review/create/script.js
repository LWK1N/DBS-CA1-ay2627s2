// TODO: Implement the necessary code for create review functionality

// Store the member's selected star rating.
// A value of 0 indicates that no rating has been selected.
let selectedRating = 0;

document.addEventListener("DOMContentLoaded", () => {
    
    // Check authentication
    const token = localStorage.getItem("token");
    
    if (!token) {
        window.location.href = "/auth/login";
        return;
    }

    // Load products
    loadProducts();

    // Capture the selected rating from the star button's data-value
    // attribute and update the visual rating display.
    const stars =document.querySelectorAll(".star");

    stars.forEach(star => {
        star.addEventListener("click", () => {
            selectedRating = Number(star.dataset.value);
            updateStars();
        });
    });

    // Handle form submission
    document.getElementById("reviewForm")
        .addEventListener("submit", createReview);
});

// Retrieve products that the member is eligible to review
// based on completed orders and existing reviews.
async function loadProducts() {

    const token = localStorage.getItem("token");
    const productSelect = document.getElementById("productId");
    const submitButton = document.getElementById("submitReview");

    try {
        // Request eligible products using the authenticated member's JWT token.
        const response = await fetch("/api/review/products", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            showMessage(data.message || "Failed to load product.", "error");
            return;
        }

        // Clear existing dropdown options
        productSelect.innerHTML = '<option value="">Select a products</option>';

        // Check whether the member has eligible products
        if (data.products.length === 0) {
            showMessage("You have no products available for review.", "error");
            return;
        }

        // Populate the dropdown with eligible products returned
        // by the database function.
        data.products.forEach(product => {
            const option = document.createElement("option");

            option.value = product.id;
            option.textContent = product.name;

            productSelect.appendChild(option);
        });

        // Preselect the product chosen from the product catalogue,
        // provided that the member is still eligible to review it.
        const selectedProductId = localStorage.getItem("selectedProductId");

        if (selectedProductId &&
            data.products.some(
                product => String(product.id) === selectedProductId
            )
        ) {
            productSelect.value = selectedProductId;
        }

        // Enable submission once eligible products are available.
        submitButton.disabled = false;
    } catch (error) {
        console.error(error);
        showMessage("Failed to load products.", "error")
    }
}

// Update the appearance of the star buttons according to
// the selected rating and provide accessible selection feedback.
function updateStars() {
    const stars = document.querySelectorAll(".star");

    stars.forEach(star => {
        const value = Number(star.dataset.value);

        // Highlight all stars up to the selected rating.
        star.classList.toggle("active", value <= selectedRating);

        // Update the accessible pressed state of the selected rating button.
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

// Create Review
// Validate the review form and submit the product ID, rating
// and review content through an authenticated POST request.
async function createReview(event) {

    // Prevent the default form submission from reloading the page.
    event.preventDefault();

    const token = localStorage.getItem("token");
    const productId = Number(document.getElementById("productId").value);
    const reviewText = document.getElementById("reviewText").value.trim();

    // Ensure that a product, rating and review content are provided.
    // Additional business rules are enforced by the database procedure.
    if (!productId || !selectedRating || !reviewText) {
        showMessage("Please complete all fields.", "error");
        return;
    }

    const submitButton = document.getElementById("submitReview");

    // Prevent duplicate review submissions while the request is processing.
    submitButton.disabled = true;
    submitButton.textContent = "Submitting...";

    try {
        // Send the review information to the backend.
        // The member's identity is obtained from the verified JWT token.
        const response = await fetch("/api/review/create", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                productId: productId,
                rating: selectedRating,
                reviewText: reviewText
            })
        });

        const data = await response.json();

        if (!response.ok) {
            showMessage(data.message || "Failed to create review.", "error");
            return;
        }

        showMessage(data.message || "Review created successfully.", "success");

        // Clear form after successful submission
        document.getElementById("reviewText").value = "";

        selectedRating = 0;

        updateStars();

        // Refresh the eligible products after successful creation
// so that the reviewed product is no longer available for selection.
        await loadProducts();
        
    } catch (error) {
        console.error(error);
        showMessage("An unexpected error occurred.", "error");
    } finally {
        // Enable submission only when eligible products remain.
        submitButton.disabled = 
            document.getElementById("productId").options.length <= 1;
        submitButton.textContent = "Submit Review";
    }
}

// Display success or error feedback without refreshing the page.
// Use textContent to prevent messages from being interpreted as HTML.
function showMessage(text, type) {
    const message = document.getElementById("message");

    message.textContent = text;

    message.className = `message ${type}`;
}