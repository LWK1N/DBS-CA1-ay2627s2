const reviewModel = require("../models/reviewModel");

// Create a product review for an authenticated member.
// Purchase eligibility and review validation are enforced
// by the database stored procedure.
module.exports.createReview = async (req, res) => {
    try {
        // Obtain the member ID from the verified JWT token
        // instead of accepting it from the request body.
        const memberId = req.user.id;

        const {
            productId,
            rating,
            reviewText
        } = req.body;

        // Call the model to execute the create_review procedure.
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

        // Handle database business rule and constraint violations:
        // P0001: Custom database exception.
        // 23505: Unique constraint violation (e.g. duplicate review).
        // 23514: Check constraint violation (e.g. invalid rating).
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

// Retrieve products that the authenticated member is eligible to review.
// Only completed purchases that have not already been reviewed are included.
module.exports.getReviewableProducts = async (req, res) => {
    try {
        const memberId = req.user.id;

        // Retrieve eligible products using the database function.
        const products = await reviewModel.getReviewableProducts(memberId);

        // The frontend uses this list to restrict review buttons
        // and populate the product selection field.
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

// Retrieve reviews belonging to the authenticated member.
module.exports.getReviews = async (req, res) => {
    try {
        const memberId = req.user.id;

        // Retrieve only the member's own reviews for the
        // My Reviews management page.
        const reviews = await reviewModel.getReviews(memberId);

        return res.status(200).json({
            success: true,
            reviews: reviews
        });
    } catch (error) {
        console.error(error);

        // Return the custom validation message from PostgreSQL.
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

// Delete a review owned by the authenticated member.
module.exports.deleteReview = async (req, res) => {
    try {
        const memberId = req.user.id;

        // Obtain the review ID from the URL parameter.
        const reviewId = req.params.id;

        // The stored procedure checks review ownership before deletion.
        // Associated comments are removed through ON DELETE CASCADE.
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

        // Handle invalid review IDs or unauthorized deletion attempts
        // rejected by the stored procedure.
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

// Update the rating and content of a member's existing review.
module.exports.updateReview = async (req, res) => {
    try {
        const memberId = req.user.id;
        const reviewId = req.params.id;

        // Extract the updated review information from the request body.
        const {
            rating,
            reviewText
        } = req.body;

        // The stored procedure validates review ownership,
        // rating range and review content before updating.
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

        // Handle business rule violations, invalid review values
        // and incorrect input data types.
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