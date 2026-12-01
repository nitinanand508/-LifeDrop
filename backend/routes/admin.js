
const express = require('express');
const db = require('../config/db');

const verifyToken = require('../middleware/authMiddleware');
const verifyAdmin = require('../middleware/adminMiddleware');

const router = express.Router();

// ADMIN DASHBOARD STATISTICS API
router.get('/stats', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const [
            [users],
            [donors],
            [hospitals],
            [requests],
            [pendingRequests],
            [inventory]
        ] = await Promise.all([
            db.query('SELECT COUNT(*) AS total FROM users'),

            db.query('SELECT COUNT(*) AS total FROM donors'),

            db.query('SELECT COUNT(*) AS total FROM hospitals'),

            db.query('SELECT COUNT(*) AS total FROM blood_requests'),

            db.query(
                "SELECT COUNT(*) AS total FROM blood_requests WHERE status = 'pending'"
            ),

            db.query(
                'SELECT COALESCE(SUM(units), 0) AS total FROM blood_inventory'
            )
        ]);

        res.json({
            success: true,
            statistics: {
                totalUsers: Number(users[0].total),
                totalDonors: Number(donors[0].total),
                totalHospitals: Number(hospitals[0].total),
                totalRequests: Number(requests[0].total),
                pendingRequests: Number(pendingRequests[0].total),
                availableBloodUnits: Number(inventory[0].total)
            }
        });

    } catch (error) {
        console.error('Admin statistics error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch dashboard statistics'
        });
    }
});

module.exports = router;
