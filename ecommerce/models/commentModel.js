const { query } = require("../config/database");

// Create either a top-level comment or a reply to another comment.
module.exports.createComment = async (
    memberId,
    reviewId,
    commentText,
    parentCommentId
) => {
    // The stored procedure validates member permissions,
    // comment content and the parent comment relationship.
    const sql = `
        CALL public.create_comment($1, $2, $3, $4)
    `;

    // A null parentCommentId represents a top-level comment.
    // A valid parentCommentId represents a reply.
    const values = [
        memberId,
        reviewId,
        commentText,
        parentCommentId
    ];

    // Execute the procedure using parameterized values.
    return query(sql, values);
}

// Retrieve all comments and replies associated with a review.
module.exports.getComments = async function (reviewId) {
    // The database function returns comment information,
    // usernames, parent relationships and deletion status.
    const sql = `
        SELECT *
        FROM public.get_comments($1)
    `;

    const result = await query(sql, [reviewId]);

    // Parent comment information allows the frontend
    // to organize comments into discussion threads.
    return result.rows;
}

// Delete a comment belonging to the authenticated member.
module.exports.deleteComment = async function (
    memberId,
    commentId
) {
    // The stored procedure checks comment ownership.
    // Comments without replies are physically deleted,
    // while comments with replies are soft-deleted
    // to preserve the discussion structure.
    const sql = `
        CALL public.delete_comment($1, $2)
    `;

    await query(sql, [memberId, commentId]);
};