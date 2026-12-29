const { query } = require("../config/database");

// Retrieve all products together with their average ratings
// and total number of reviews.
const getAllProducts = async () => {
  // Use LEFT JOIN to include products without any reviews.
  // The database function calculates the rating statistics
  // using aggregate operations.
  const sql = `
    SELECT
      p.*,
      r.average_rating,
      r.review_count
    FROM public.product p
    LEFT JOIN public.get_product_rating_summary() r
      ON p.id = r.product_id
    ORDER BY p.id
  `;

  const result = await query(sql);

  return result.rows;
};

const getProductById = async (id) => {
  const result = await query("SELECT * FROM public.product WHERE id = $1", [id]);
  return result.rows[0];
};

const getProductWithReviews = async (id) => {
  const product = await query("SELECT * FROM public.product WHERE id = $1", [id]);
  const reviews = await query(
    `SELECT r.id, r.member_id, r.rating, r.review_text, r.updated_at,
            m.username AS member_username
     FROM public.review r
     JOIN public.member m ON r.member_id = m.id
     WHERE r.product_id = $1
     ORDER BY r.updated_at DESC`,
    [id]
  );
  return { product: product.rows[0], reviews: reviews.rows };
};

module.exports = { getAllProducts, getProductById, getProductWithReviews };