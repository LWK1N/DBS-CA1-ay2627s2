const commentModel = require("../models/commentModel");

// Create Comment
module.exports.createComment = async (requestAnimationFrame, res) => {
    try {
        const memberId = requestAnimationFrame.user.id;

        const {
            reviewId,
            commentText,
            parentCommentId = null
        } = requestAnimationFrame.body;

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

module.exports.getComments = async function (req, res) {
    try {
        const reviewId = Number(req.params.reviewId);

        if (!Number.isInteger(reviewId) || reviewId <= 0) {
            return res.status(400).json({
                message: "Invalid review ID."
            });
        }

        const comments = await commentModel.getComments(reviewId);

        return res.status(200).json({
            success: true,
            comments: comments
        });
    } catch (error) {
        console.error(error);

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

 module.exports.deleteComment = async function (req, res) {
    try {
        const memberId = req.user.id;
        const commentId = Number(req.body.commentId);

        if (!Number.isInteger(commentId) || commentId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid comment ID."
            });
        }

        await commentModel.deleteComment(memberId, commentId);

        return res.status(200).json({
            success: true,
            message: "Comment deleted successfully."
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
            message: "Failed to delete comment."
        });
    }
 };