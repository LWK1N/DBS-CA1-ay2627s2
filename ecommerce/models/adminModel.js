const { query } = require("../config/database");

module.exports.getSaleOrderSummary = async function (
    startDate,
    endDate,
    productType,
    gender,
    status,
    sortBy
) {
    const sql = `
        SELECT *
        FROM public.get_sale_order_summary(
            $1, $2, $3, $4, $5, $6
        )
    `;

    const result = await query(sql, [
        startDate,
        endDate,
        productType,
        gender,
        status,
        sortBy
    ]);

    return result.rows;
};