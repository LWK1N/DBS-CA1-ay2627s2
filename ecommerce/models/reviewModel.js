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

    return db.query(sql, values);
}