const { query } = require("../config/database");

// Retrieve summarized sales order data using the selected
// filters and sorting option.
module.exports.getSaleOrderSummary = async function (
    startDate,
    endDate,
    productType,
    gender,
    status,
    sortBy
) {
    // Call the database function that performs joins, filtering,
    // grouping, sorting and aggregate calculations.
    const sql = `
        SELECT *
        FROM public.get_sale_order_summary(
            $1, $2, $3, $4, $5, $6
        )
    `;

    // Use parameterized inputs to prevent SQL injection.
    // Null filter values allow the function to include all
    // matching records without applying that particular filter.
    const result = await query(sql, [
        startDate,
        endDate,
        productType,
        gender,
        status,
        sortBy
    ]);

    // Return the sales records and calculated summary statistics.
    return result.rows;
};