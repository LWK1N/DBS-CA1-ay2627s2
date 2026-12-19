// TODO: Implement the necessary code for create review functionality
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

    // Handle star rating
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

// Load Products
async function loadProducts() {

    const token = localStorage.getItem("token");
    const productSelect = document.getElementById("productId");
    const submitButton = document.getElementById("submitReview");

    try {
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

        // Addeligible products to dropdown
        data.products.forEach(product => {
            const option = document.createElement("option");

            option.value = product.id;
            option.textContent = product.name;

            productSelect.appendChild(option);
        });

        // Automatically select the chosen product
        const selectedProductId = localStorage.getItem("selectedProductId");

        if (selectedProductId &&
            data.products.some(
                product => String(product.id) === selectedProductId
            )
        ) {
            productSelect.value = selectedProductId;
        }

        submitButton.disabled = false;
    } catch (error) {
        console.error(error);
        showMessage("Failed to load products.", "error")
    }
}

// Update Star Rating
function updateStars() {
    const stars = document.querySelectorAll(".star");

    stars.forEach(star => {
        const value = Number(star.dataset.value);

        star.classList.toggle("active", value <= selectedRating);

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
async function createReview(event) {

    event.preventDefault();

    const token = localStorage.getItem("token");
    const productId = Number(document.getElementById("productId").value);
    const reviewText = document.getElementById("reviewText").value.trim();

    // Basic frontend validation
    if (!productId || !selectedRating || !reviewText) {
        showMessage("Please complete all fields.", "error");
        return;
    }

    const submitButton = document.getElementById("submitReview");

    submitButton.disabled = true;
    submitButton.textContent = "Submitting...";

    try {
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

        await loadProducts();
        
    } catch (error) {
        console.error(error);
        showMessage("An unexpected error occurred.", "error");
    } finally {
        submitButton.disabled = document.getElementById("productId").DOCUMENT_POSITION_DISCONNECTED.length <= 1;
        submitButton.textContent = "Submit Review";
    }
}

// Display Message
function showMessage(text, type) {
    const message = document.getElementById("message");

    message.textContent = text;

    message.className = `message ${type}`;
}