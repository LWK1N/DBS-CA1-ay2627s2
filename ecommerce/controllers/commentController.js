const commentModel = require("../models/commentModel");

// Create a top-level comment or reply to an existing comment.
// Comment permissions are enforced by the database stored procedure.
module.exports.createComment = async (req, res) => {
    try {
        // Obtain the authenticated member ID from the JWT token.
        const memberId = req.user.id;

        // A null parentCommentId represents a top-level comment.
        // A specified parentCommentId represents a reply.
        const {
            reviewId,
            commentText,
            parentCommentId = null
        } = req.body;

        // The stored procedure validates the review, comment content,
        // member permissions and parent comment relationship.
        await commentModel.createComment(
            memberId,
            reviewId,
            commentText,
            parentCommentId
        );

        return res.status(201).json({
            success: true,
            message: "Comment created successfully."
        });
    } catch (error) {
        console.error(error);

        if (
            error.code === "P0001" ||
            error.code === "23503" ||
            error.code === "23514" ||
            error.code === "22P02"
        ) {
            return res.status(400).json({
                success: false,
                message: error.code === "P0001"
                    ? error.message
                    : "Invalid comment information."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to create comment."
        });
    }
};

// Retrieve all comments and replies belonging to a specific review.
module.exports.getComments = async function (req, res) {
    try {
        // Convert and validate the review ID from the URL parameter.
        const reviewId = Number(req.params.reviewId);

        if (!Number.isInteger(reviewId) || reviewId <= 0) {
            return res.status(400).json({
                message: "Invalid review ID."
            });
        }

        // Retrieve comment records, including parent comment
        // information used to construct the reply threads.
        const comments = await commentModel.getComments(reviewId);

        return res.status(200).json({
            success: true,
            comments: comments
        });
    } catch (error) {
        console.error(error);

        // Handle custom database validation errors.
        if (error.code === "P0001") {
            return res.status(400).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message: "Failed to retrieve comments."
        });
    }
};

// Delete a comment owned by the authenticated member.
 module.exports.deleteComment = async function (req, res) {
    try {
        // Obtain the member ID from the verified JWT token.
        const memberId = req.user.id;

        const commentId = Number(req.body.commentId);

        // Reject invalid comment IDs before calling the model.
        if (!Number.isInteger(commentId) || commentId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid comment ID."
            });
        }

        // The stored procedure checks comment ownership.
        // Comments with replies use soft deletion to preserve
        // the existing discussion structure.
        await commentModel.deleteComment(memberId, commentId);

        return res.status(200).json({
            success: true,
            message: "Comment deleted successfully."
        });
    } catch (error) {
        console.error(error);

        // Handle unauthorized deletion or nonexistent comment errors
        // raised by the database stored procedure.
        if (error.code === "P0001") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to delete comment."
        });
    }
 };