let allProducts = [];

// Store product IDs that the member is eligible to review.
let reviewableProductIds = [];

document.addEventListener("DOMContentLoaded", async() => {
  const username = localStorage.getItem("username") || "User";
  document.getElementById("navUsername").textContent = username;

  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }
  
  // Retrieve review eligibility before displaying product cards.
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

// Create a top-level comment or reply using an authenticated
// POST request and return whether the submission was successful.
async function createComment(
  reviewId,
  commentText,
  parentCommentId = null
) {
  const token = localStorage.getItem("token");

  try {
    const response = await fetch("/api/comment/create", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        reviewId,
        commentText,
        parentCommentId
      })
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Failed to create comment");
      return false;
    }

    return true;
  } catch (error) {
    console.error(error);
    alert("Failed to create comment.");
    return false;
  }
}

// =============================================================
// TODO: Implement this function to delete a comment
// This function should:
// 1. Read the comment ID from the form
// 2. Send a DELETE request to /api/comment/delete
// 3. Display a success or error message
// =============================================================

// Confirm deletion before sending the DELETE request.
// Refresh the comment list after successful deletion.
async function deleteComment(commentId, reviewId) {
  const confirmed = await showDeleteConfirmation(
    "Delete Comment?",
    "Are you sure you want to delete this comment?"
  );
  
  if (!confirmed) {
    return;
  }

  const token = localStorage.getItem("token");

  try {
    const response = await fetch("/api/comment/delete", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({commentId})
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Failed to delete comment.");
      return;
    }

    await loadComments(reviewId);
  } catch (error) {
    console.error(error);
    alert("Something went wrong.");
  }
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
    // Check whether the member is eligible to review this product.
    const canReview = reviewableProductIds.includes(Number(p.id));
    const reviewCount = Number(p.reviewCount || 0);

    // Retrieve the average rating and review count calculated
// by the PostgreSQL function and convert the rating into stars.
    const averageRating = Number(p.averageRating || 0);

    const filledStars = Math.round(averageRating);
    const stars = "★".repeat(filledStars) +
                  "☆".repeat(5 - filledStars);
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
          <div class="product-rating"> 
            <span class="rating-stars">${stars}</span>

            <span class="rating-number">
              ${reviewCount > 0
                ? averageRating.toFixed(1)
                : "No ratings"
              }
            </span>

            <span class="rating-count">
              (${reviewCount} reviews)
            </span>
          </div>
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

// Validate review eligibility before redirecting
// the member to the review creation page.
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

  // Store the selected product information for the review form.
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

// Retrieve and display product reviews and their associated comments
// inside the review modal.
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
      content.textContent = review.reviewText;

      card.appendChild(username);
      card.appendChild(rating);
      card.appendChild(content);

      const memberId = Number(localStorage.getItem("memberId"));

      const commentSection = document.createElement("div");
      commentSection.classList.add("comment-section");

      const commentTitle = document.createElement("h4");
      commentTitle.textContent = "Comments";

      commentSection.appendChild(commentTitle);

      const commentList = document.createElement('div');

      commentList.id = `commentList-${review.id}`;
      commentList.classList.add("comment-list");

      // Store the review author's ID for identifying author replies.
      commentList.dataset.authorId = review.memberId;

      commentSection.appendChild(commentList);

      // Review author cannot create a top-level comment
      if (memberId !== Number(review.memberId)) {
        const commentForm = createCommentForm(review.id);

        commentSection.appendChild(commentForm);
      }

      card.appendChild(commentSection);

      reviewList.appendChild(card);

      loadComments(review.id);
    });
  } catch (error) {
    console.error(error);
    reviewList.textContent = "Failed to load reviews.";
  }
}

// Close the review modal without leaving the product page.
function closeReviews() {
  document.getElementById("reviewModal").close();
}

// Retrieve products eligible for review based on completed
// purchases and existing review records.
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

// Generate a reusable form for top-level comments and replies.
// The optional parent comment ID identifies the reply relationship.
function createCommentForm(reviewId, parentCommentId = null, replyUsername = null) {
  const form = document.createElement("form");
  form.classList.add("comment-form");

  const input = document.createElement("input");

  input.type = "text";
  input.placeholder = replyUsername
    ? `Reply to @${replyUsername}...`
    : "Write a comment...";

  input.required = true;

  const button = document.createElement("button");
  
  button.type = "submit";
  button.textContent = "Post";

  form.appendChild(input);
  form.appendChild(button);

  form.addEventListener("submit", async function(event) {
    event.preventDefault();

    const commentText = input.value.trim();

    if (!commentText) {
      alert("Please enter a comment.");
      return;
    }

    // Prevent duplicate submissions while processing the request.
    button.disabled = true;

    try {
      const success = await createComment(
        reviewId,
        commentText,
        parentCommentId
      );

      if (success) {
        input.value = "";
        await loadComments(reviewId);
      }
    }finally {
      button.disabled = false;
    }
  });

  return form;
}

// Retrieve all comments and replies associated with a review.
async function loadComments(reviewId) {
  const token = localStorage.getItem("token");

  const commentList = document.getElementById(`commentList-${reviewId}`);

  if (!commentList) return;

  try {
    const response = await fetch(
      `/api/comment/retrieve/${reviewId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      commentList.textContent = "Unable to load comment.";
      return;
    }

    displayComments(data.comments, commentList);
  } catch (error) {
    console.error(error);
    commentList.textContent = "Failed to load comments."
  }
}

// Group comments and nested replies into discussion threads
// while maintaining the same indentation level for replies.
function displayComments(comments, commentList) {
  commentList.innerHTML = "";
  const authorId = Number(commentList.dataset.authorId);

  if (comments.length === 0) {
    commentList.textContent = "No comments yet.";
    return;
  }

  const topLevelComments = comments.filter(
    comment => comment.parentCommentId === null
  );

  // Create a lookup map for locating parent comments by ID.
  const commentMap = new Map(
    comments.map(comment => [comment.commentId, comment])
  );

  // Trace the parent comment relationships to identify
  // the original top-level comment of each reply.
  function getRootId(comment) {
    while (comment.parentCommentId !== null) {
      comment = commentMap.get(comment.parentCommentId);

      if(!comment) return null;
    }
    return comment.commentId;
  }

  topLevelComments.forEach(comment => {
    const thread = document.createElement("div");
    thread.classList.add("comment-thread");

    thread.appendChild(createCommentCard(comment, authorId));

    // Find all replies belonging to this thread
    const replies = comments.filter(item =>
      item.parentCommentId !== null &&
      getRootId(item) === comment.commentId
    );

    if (replies.length > 0) {
      const replyList = document.createElement("div");
      replyList.classList.add("reply-list");
      replyList.hidden = true;

      const toggleButton = document.createElement("button");
      toggleButton.type = "button";
      toggleButton.classList.add("view-replies");

      toggleButton.textContent = `View replies (${replies.length})`;

      replies.forEach(reply => {
        replyList.appendChild(createCommentCard(reply, authorId));
      });

      toggleButton.addEventListener("click", function () {
        replyList.hidden = !replyList.hidden;

        toggleButton.textContent = replyList.hidden
          ? `View replies (${replies.length})`
          : "Hide replies";
      });

      thread.appendChild(toggleButton);
      thread.appendChild(replyList);
    }

    commentList.appendChild(thread);
  });
}

// Generate a comment card with username, content, date,
// author label, reply button and ownership-based deletion.
function createCommentCard(comment, authorId) {
  const card = document.createElement("div");
  card.classList.add("comment-card");

  // Display a placeholder for deleted comments to preserve
  // the existing reply structure.
  if (comment.isDeleted) {
    const message = document.createElement("p");

    message.classList.add("deleted-comment");
    message.textContent = "This comment has been deleted.";

    card.appendChild(message);

    return card;
  }

  const username = document.createElement("strong");
  username.classList.add("comment-username");
  username.textContent = comment.memberUsername;

  const content = document.createElement("p");
  content.classList.add("comment-content");

  // Display the username of the member being replied to.
  if (comment.parentUsername) {
    const mention = document.createElement("span");
    mention.classList.add("comment-mention");

    mention.textContent = `@${comment.parentUsername} `;

    content.appendChild(mention);
  }

  content.appendChild(document.createTextNode(comment.commentText));

  const commentHeader = document.createElement("div");
  commentHeader.className = "comment-header";

  commentHeader.appendChild(username);

  // Identify the original review author
  if (Number(comment.memberId) === authorId) {
    const authorBadge = document.createElement("span");

    authorBadge.className = "author-badge";
    authorBadge.textContent = "Author";

    commentHeader.appendChild(authorBadge);
  }

  // Display comment date
  const commentDate = document.createElement("span");
  commentDate.className = "comment-date";

  if (comment.createdAt) {
    const date = new Date(comment.createdAt);

    if (!Number.isNaN(date.getTime())) {
      commentDate.textContent = date.toLocaleDateString("en-SG", {
        day: "numeric",
        month: "short",
        year: "numeric"
      });
    }
  }

  commentHeader.appendChild(commentDate);

  card.appendChild(commentHeader);
  card.appendChild(content);

  const replyButton = document.createElement("button");

  replyButton.type = "button";
  replyButton.classList.add("reply-button");
  replyButton.textContent = "Reply";

  replyButton.addEventListener("click", function () {
    //Remove any previously opened reply form
    const existingForm = document.querySelector(".reply-form");

    if (existingForm) {
      existingForm.remove();
    }

    // Create reply form
    const replyForm = createCommentForm(
      comment.reviewId,
      comment.commentId,
      comment.memberUsername
    );

    replyForm.classList.add("reply-form");

    card.appendChild(replyForm);

    replyForm.querySelector("input").focus();
  });

  card.appendChild(replyButton);

  const memberId = Number(localStorage.getItem("memberId"));

  // Only the comment owner can see the Delete button
  if (memberId === Number(comment.memberId)) {
    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.classList.add("delete-comment-button");
    deleteButton.textContent = "Delete";

    // Only display the Delete button to the comment owner.
    deleteButton.addEventListener("click", function () {
      deleteComment(
        comment.commentId,
        comment.reviewId
      );
    });

    card.appendChild(deleteButton);
  }

  return card;
}