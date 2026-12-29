const { query } = require("../config/database");

// Create a review for a product purchased by the member.
module.exports.createReview = async (
    memberId,
    productId,
    rating,
    reviewText
) => {
    // The stored procedure validates purchase eligibility,
    // completed order status, rating and duplicate reviews.
    const sql = `
    CALL public.create_review($1, $2, $3, $4)
    `;

    // Pass user input as parameters to prevent SQL injection.
    const values = [
        memberId,
        productId,
        rating,
        reviewText
    ];

    return query(sql, values);
};

// Retrieve products eligible for review by the member.
module.exports.getReviewableProducts = async (memberId) => {
    // The database function returns products from completed orders
    // that have not already been reviewed by the member.
    const sql = `
        SELECT *
        FROM public.get_reviewable_products($1)
    `;

    const result = await query(sql, [memberId]);

    return result.rows;
};

// Retrieve all reviews belonging to a specific member.
module.exports.getReviews = async (memberId) => {
    // Retrieve the member's reviews together with the
    // associated product information.
    const sql = `
        SELECT *
        FROM public.get_reviews($1)
    `;

    const result = await query(sql, [memberId]);

    return result.rows;
};

// Delete a review belonging to the authenticated member.
module.exports.deleteReview = async (memberId, reviewId) => {
    // The stored procedure checks review ownership before deletion.
    // Related comments are removed through ON DELETE CASCADE.
    const sql = `
        CALL public.delete_review($1, $2)
    `;

    const values = [
        memberId,
        reviewId
    ];

    return query(sql, values);
};

// Update the rating and content of an existing review.
module.exports.updateReview = async (
    memberId,
    reviewId,
    rating,
    reviewText
) => {
    // The stored procedure validates ownership and review content
    // before updating the review and its modification timestamp.
    const sql = `
        CALL public.update_review($1, $2, $3, $4)
    `;

    const values = [
        memberId,
        reviewId,
        rating,
        reviewText
    ]

    return query(sql, values);
};