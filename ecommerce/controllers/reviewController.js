const reviewModel = require("../models/reviewModel");

module.exports.createReview = async (req, res) => {
    try {
        const memberId = res.locals.memberId;

        const {
            productId,
            rating,
            reviewText
        } = req.body;

        await reviewModel.createReview(
            memberId,
            productId,
            rating,
            reviewText
        );

        return res.status(201).json({
            message: "Review created successfully."
        });
    } catch (error) {
        console.error(error);

        if (
            error.code === "P0001" ||
            error.code === "23505" ||
            error.code === "23514"
        ) {
            return res.status(400).json({
                message: error.code === "P0001"
                    ? error.message
                    : "Review violates a database constraint."
            });
        }

        return res.status(500).json({
            message: "An unexpected database error occurred."
        });
    }
};