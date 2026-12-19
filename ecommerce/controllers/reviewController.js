const e = require("express");
const reviewModel = require("../models/reviewModel");

module.exports.createReview = async (req, res) => {
    try {
        const memberId = req.user.id;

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

module.exports.getReviewableProducts = async (req, res) => {
    try {
        const memberId = req.user.id;
        const products = await reviewModel.getReviewableProducts(memberId);

        return res.status(200).json({
            success: true,
            products: products
        });
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve reviewable products."
        });
    };
}

// Retrieve member's own reviews
module.exports.getReviews = async (req, res) => {
    try {
        const memberId = req.user.id;
        const reviews = await reviewModel.getReviews(memberId);

        return res.status(200).json({
            success: true,
            reviews: reviews
        });
    } catch (error) {
        console.error(error);

        if (error.code === "P0001") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve reviews."
        });
    }
};

// Delete Review
module.exports.deleteReview = async (req, res) => {
    try {
        const memberId = req.user.id;
        const reviewId = req.params.id;

        await reviewModel.deleteReview(
            memberId,
            reviewId
        );

        return res.status(200).json({
            success: true,
            message: "Review deleted successfully."
        });
    } catch  (error) {
        console.error(error);

        if (error.code === "P0001") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to delete review."
        });
    }
};

// Update Review
module.exports.updateReview = async (req, res) => {
    try {
        const memberId = req.user.id;
        const reviewId = req.params.id;

        const {
            rating,
            reviewText
        } = req.body;

        await reviewModel.updateReview(
            memberId,
            reviewId,
            rating,
            reviewText
        );

        return res.status(200).json({
            success: true,
            message: "Review updated successfully."
        });
    } catch (error) {
        console.error(error);

        if (
            error.code === "P0001" ||
            error.code === "23514" ||
            error.code === "22P02"
        ) {
            return res.status(400).json({
                success: false,
                message: error.code === "P0001"
                    ? error.message
                    : "Invalid review information."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update review."
        });
    }
};