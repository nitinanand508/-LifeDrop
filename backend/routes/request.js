
const express = require('express');
const db = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');
const verifyAdmin = require('../middleware/adminMiddleware');

const router = express.Router();

const validGroups = [
    'A+', 'A-', 'B+', 'B-',
    'AB+', 'AB-', 'O+', 'O-'
];

const validStatuses = ['pending', 'approved', 'rejected'];


// CREATE BLOOD REQUEST API
router.post('/create', verifyToken, async (req, res) => {
    try {
        const {
            hospital_id,
            blood_group,
            units,
            required_by
        } = req.body;

        if (!hospital_id || !blood_group || !units || !required_by) {
            return res.status(400).json({
                success: false,
                message: 'Please provide all required fields'
            });
        }

        if (!validGroups.includes(blood_group)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid blood group'
            });
        }

        if (!Number.isInteger(Number(units)) || Number(units) < 1) {
            return res.status(400).json({
                success: false,
                message: 'Units must be a positive whole number'
            });
        }

        const [hospital] = await db.query(
            'SELECT id FROM hospitals WHERE id = ? AND verified = 1',
            [hospital_id]
        );

        if (hospital.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Verified hospital not found'
            });
        }

        const [result] = await db.query(
            `INSERT INTO blood_requests
            (user_id, hospital_id, blood_group, units, required_by, status)
            VALUES (?, ?, ?, ?, ?, 'pending')`,
            [
                req.user.id,
                hospital_id,
                blood_group,
                Number(units),
                required_by
            ]
        );

        res.status(201).json({
            success: true,
            message: 'Blood request created successfully',
            request_id: result.insertId
        });

    } catch (error) {
        console.error('Blood request error:', error);

        res.status(500).json({
            success: false,
            message: error.sqlMessage || 'Server error'
        });
    }
});


// GET MY BLOOD REQUESTS API
router.get('/my-requests', verifyToken, async (req, res) => {
    try {
        const [requests] = await db.query(
            `SELECT
                br.id,
                br.blood_group,
                br.units,
                br.required_by,
                br.status,
                br.created_at,
                h.hospital_name,
                h.city
            FROM blood_requests br
            JOIN hospitals h ON h.id = br.hospital_id
            WHERE br.user_id = ?
            ORDER BY br.created_at DESC`,
            [req.user.id]
        );

        res.status(200).json({
            success: true,
            count: requests.length,
            requests
        });

    } catch (error) {
        console.error('Fetch requests error:', error);

        res.status(500).json({
            success: false,
            message: error.sqlMessage || 'Server error'
        });
    }
});


// ADMIN: GET ALL BLOOD REQUESTS
router.get('/all', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const [requests] = await db.query(`
            SELECT
                br.id AS request_id,
                br.user_id,
                u.full_name,
                u.email,
                u.phone,
                br.hospital_id,
                h.hospital_name,
                h.city,
                br.blood_group,
                br.units,
                br.required_by,
                br.status,
                br.created_at
            FROM blood_requests br
            JOIN users u ON u.id = br.user_id
            JOIN hospitals h ON h.id = br.hospital_id
            ORDER BY br.created_at DESC
        `);

        res.json({
            success: true,
            count: requests.length,
            requests
        });

    } catch (error) {
        console.error('Admin fetch requests error:', error);

        res.status(500).json({
            success: false,
            message: error.sqlMessage || 'Unable to fetch blood requests'
        });
    }
});


// ADMIN: APPROVE OR REJECT BLOOD REQUEST
router.put('/:id/status', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const requestId = Number(req.params.id);
        const status = String(req.body.status || '').trim().toLowerCase();

        if (!Number.isInteger(requestId) || requestId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid request ID'
            });
        }

        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Status must be pending, approved or rejected'
            });
        }

        const [existing] = await db.query(
            'SELECT id FROM blood_requests WHERE id = ?',
            [requestId]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Blood request not found'
            });
        }

        const [result] = await db.query(
            'UPDATE blood_requests SET status = ? WHERE id = ?',
            [status, requestId]
        );

        res.status(200).json({
            success: true,
            message: `Blood request ${status} successfully`,
            requestId,
            status,
            changed: result.affectedRows > 0
        });

    } catch (error) {
        console.error('Update request status error:', error);

        res.status(500).json({
            success: false,
            message: error.sqlMessage || 'Unable to update request status'
        });
    }
});

module.exports = router;
