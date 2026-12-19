const { query } = require("../config/database");

module.exports.createReview = async (
    memberId,
    productId,
    rating,
    reviewText
) => {
    const sql = `
    CALL public.create_review($1, $2, $3, $4)
    `;

    const values = [
        memberId,
        productId,
        rating,
        reviewText
    ];

    return query(sql, values);
};

module.exports.getReviewableProducts = async (memberId) => {
    const sql = `
        SELECT *
        FROM public.get_reviewable_products($1)
    `;

    const result = await query(sql, [memberId]);

    return result.rows;
};

// Retrieve all reviews beloging to a member
module.exports.getReviews = async (memberId) => {
    const sql = `
        SELECT *
        FROM public.get_reviews($1)
    `;

    const result = await query(sql, [memberId]);

    return result.rows;
};

// Delete Review
module.exports.deleteReview = async (memberId, reviewId) => {
    const sql = `
        CALL public.delete_review($1, $2)
    `;

    const values = [
        memberId,
        reviewId
    ];

    return query(sql, values);
};

// Update Review
module.exports.updateReview = async (
    memberId,
    reviewId,
    rating,
    reviewText
) => {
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