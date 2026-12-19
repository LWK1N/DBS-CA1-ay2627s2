let allProducts = [];
let reviewableProductIds = [];

document.addEventListener("DOMContentLoaded", async() => {
  const username = localStorage.getItem("username") || "User";
  document.getElementById("navUsername").textContent = username;

  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }
  // Load eligible products first
  await loadReviewableProducts();

  await loadProducts();
});

// =============================================================
// TODO: Implement this function to create a comment
// This function should:
// 1. Read the review ID and comment text from the form
// 2. Send a POST request to /api/comment/create
// 3. Display a success or error message
// =============================================================
function createComment(reviewId) {
  // TODO: Students to implement this function
}

// =============================================================
// TODO: Implement this function to delete a comment
// This function should:
// 1. Read the comment ID from the form
// 2. Send a DELETE request to /api/comment/delete
// 3. Display a success or error message
// =============================================================
function deleteComment(commentId) {
  // TODO: Students to implement this function
}

async function loadProducts() {
  const token = localStorage.getItem("token");
  try {
    const res = await fetch("/api/product/retrieve/all", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (data.success) {
      allProducts = data.products;
      renderProducts(allProducts);
    } else {
      showError(data.message);
    }
  } catch (err) {
    showError("Failed to load products. Please try again.");
  }
}

function renderProducts(products) {
  const grid = document.getElementById("productGrid");
  const countEl = document.getElementById("productCount");

  countEl.textContent = `Showing ${products.length} product${products.length !== 1 ? "s" : ""}`;

  if (products.length === 0) {
    grid.innerHTML = `
      <div class="no-results">
        <div class="no-results-icon">🔍</div>
        <h3>No products found</h3>
        <p>Try adjusting your search or filter.</p>
      </div>`;
    return;
  }

  grid.innerHTML = products.map((p) => {
    const canReview = reviewableProductIds.includes(Number(p.id));
    const stockClass = p.stockQuantity === 0 ? "out" : p.stockQuantity < 20 ? "low" : "";
    const stockLabel = p.stockQuantity === 0 ? "Out of Stock" : `${p.stockQuantity} in stock`;
    return `
      <div class="product-card">
        <div class="product-image-wrapper">
          <div class="product-image-placeholder">🍶</div>
          <span class="product-type-badge">${p.productType || "Bottle"}</span>
        </div>
        <div class="product-body">
          <div class="product-name">${p.name}</div>
          <div class="product-description">${p.description || "No description available."}</div>
          <div class="product-country">🌏 Made in ${p.country || "N/A"}</div>
          <div class="product-meta">
            <span class="product-price">S$${parseFloat(p.unitPrice).toFixed(2)}</span>
            <span class="product-stock ${stockClass}">${stockLabel}</span>
          </div>
          <div class="product-actions">
            <button class="btn-view-review" onclick="viewReviews(${p.id})">
              Reviews
            </button>
            <button class="btn-review" onclick="goToReview(${p.id})" ${canReview ? "" : "disabled"} title="${canReview ? "Write a review" : "You are not eligible to review this product"}">
              ✍️ Write a Review
            </button>
          </div>
        </div>
      </div>`;
  }).join("");
}

function filterProducts() {
  const search = document.getElementById("searchInput").value.toLowerCase();
  const category = document.getElementById("categoryFilter").value;
  const sort = document.getElementById("sortFilter").value;

  let filtered = allProducts.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(search) ||
      (p.description && p.description.toLowerCase().includes(search));
    const matchCategory = !category || p.productType === category;
    return matchSearch && matchCategory;
  });

  if (sort === "price-asc") filtered.sort((a, b) => a.unitPrice - b.unitPrice);
  else if (sort === "price-desc") filtered.sort((a, b) => b.unitPrice - a.unitPrice);
  else if (sort === "name-asc") filtered.sort((a, b) => a.name.localeCompare(b.name));

  renderProducts(filtered);
}

function goToReview(productId) {
  // Check review eligibility
  if (!reviewableProductIds.includes(Number(productId))) {
    alert("You are not eligible to review this product.");
    return;
  }

  const product = allProducts.find(
    p => Number(p.id) === Number(productId)
  );

  if (!product) {
    return;
  }

  localStorage.setItem("selectedProductId", productId);
  localStorage.setItem("selectedProductName", product.name);
  window.location.href = "/review/create";
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}

function showError(msg) {
  const el = document.getElementById("message");
  el.textContent = msg;
  el.className = "message error";
}

// View Product Reviews
async function viewReviews(productId) {
  const token = localStorage.getItem("token");
  const modal = document.getElementById("reviewModal");
  const reviewList = document.getElementById("reviewList");
  const productName = document.getElementById("reviewProductName");

  productName.textContent = "Customer Reviews";
  reviewList.textContent = "Loading reviews...";

  if (!modal.open) {
    modal.showModal();
  }

  try {
    const response = await fetch(
      `/api/product/retrieve/${productId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      reviewList.textContent = data.message || "Failed to load review.";
      return;
    }

    // Display product name
    productName.textContent = `${data.product.name} - Reviews`;

    // Clear existing reviews
    reviewList.replaceChildren();

    // Check whether reviews exist
    if (data.reviews.length === 0) {
      reviewList.textContent = "No reviews available yet.";
      return;
    }

    // Display all reviews
    data.reviews.forEach(review => {
      const card = document.createElement("div");
      card.className = "customer-review";

      const username = document.createElement("h4");
      username.textContent = review.memberUsername;

      const rating = document.createElement("div");
      rating.className = "review-stars";

      rating.textContent =
        "★".repeat(review.rating) +
        "☆".repeat(5-review.rating);

      const content = document.createElement("p");
      content.className = "review-content";
      content.textContent = review.reviewText;44

      card.appendChild(username);
      card.appendChild(rating);
      card.appendChild(content);

      reviewList.appendChild(card);
    });
  } catch (error) {
    console.error(error);
    reviewList.textContent = "Failed to load reviews.";
  }
}

// Close Reviews
function closeReviews() {
  document.getElementById("reviewModal").close();
}

// Load products eligible for review
async function loadReviewableProducts() {
  const token = localStorage.getItem("token");

  // Reset previously loaded product IDs
  reviewableProductIds = [];

  try {
    const response = await fetch("/api/review/products", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const data = await response.json();

    if (response.ok && data.success) {
      reviewableProductIds = data.products.map(
        product => Number(product.id)
      );
    }
  } catch (error) {
    console.error("Failed to load reviewable products:", error);
  }
}