const adminModel = require("../models/adminModel");

module.exports.getSaleOrderSummary = async function (req, res) {
    try {
        const {
            startDate,
            endDate,
            productType,
            gender,
            status,
            sortBy
        } = req.query;

        const summary = await adminModel.getSaleOrderSummary(
            startDate || null,
            endDate || null,
            productType || null,
            gender || null,
            status || null,
            sortBy || "order_date"
        );

        return res.status(200).json({
            success: true,
            data: summary
        });
    } catch (error) {
        console.error(error);

        if (["P0001", "22007", "22008", "22P02"].includes(error.code)) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve sales order summary."
        });
    }
};