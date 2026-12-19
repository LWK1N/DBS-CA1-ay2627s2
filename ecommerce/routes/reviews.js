const express = require("express");
const router = express.Router();

const reviewController = require("../controllers/reviewController");
const { verifyToken } = require("../middleware/auth");

// Create review
router.post(
    "/create",
    verifyToken,
    reviewController.createReview
);

// Retrieve eligible products
router.get(
    "/products",
    verifyToken,
    reviewController.getReviewableProducts
);

// Retrieve personal reviews
router.get(
    "/retrieve/all",
    verifyToken,
    reviewController.getReviews
);

// Delete Review
router.delete(
    "/delete/:id",
    verifyToken,
    reviewController.deleteReview
)

//Update Review
router.put(
    "/update/:id",
    verifyToken,
    reviewController.updateReview   
)

module.exports = router;