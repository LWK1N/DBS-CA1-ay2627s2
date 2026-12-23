const { query } = require("../config/database");

// Create Comment
module.exports.createComment = async (
    memberId,
    reviewId,
    commentText,
    parentCommentId
) => {
    const sql = `
        CALL public.create_comment($1, $2, $3, $4)
    `;

    const values = [
        memberId,
        reviewId,
        commentText,
        parentCommentId
    ];

    return query(sql, values);
}

module.exports.getComments = async function (reviewId) {
    const sql = `
        SELECT *
        FROM public.get_comments($1)
    `;

    const result = await query(sql, [reviewId]);

    return result.rows;
}

module.exports.deleteComment = async function (
    memberId,
    commentId
) {
    const sql = `
        CALL public.delete_comment($1, $2)
    `;

    await query(sql, [memberId, commentId]);
};