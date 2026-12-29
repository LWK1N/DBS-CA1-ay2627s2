const adminModel = require("../models/adminModel");

// Retrieve the sales order summary based on the administrator's
// selected filters and sorting option.
module.exports.getSaleOrderSummary = async function (req, res) {
    try {
        // Extract filter values from the request query parameters.
        const {
            startDate,
            endDate,
            productType,
            gender,
            status,
            sortBy
        } = req.query;

        // Pass the filters to the model.
        // Null values indicate that no filter has been selected.
        // The default sorting option is order date.
        const summary = await adminModel.getSaleOrderSummary(
            startDate || null,
            endDate || null,
            productType || null,
            gender || null,
            status || null,
            sortBy || "order_date"
        );

        // Return the summarized sales data to the admin dashboard.
        return res.status(200).json({
            success: true,
            data: summary
        });
    } catch (error) {
        console.error(error);

        // Handle database validation errors:
        // P0001: Custom exception raised by PostgreSQL.
        // 22007: Invalid datetime format.
        // 22008: Datetime field overflow.
        // 22P02: Invalid input syntax.
        if (["P0001", "22007", "22008", "22P02"].includes(error.code)) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        // Return a generic message for unexpected server errors.
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve sales order summary."
        });
    }
};