
const express = require('express');
const db = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');
const verifyAdmin = require('../middleware/adminMiddleware');

const router = express.Router();

const validGroups = [
    'A+', 'A-', 'B+', 'B-',
    'AB+', 'AB-', 'O+', 'O-'
];

// DONOR REGISTRATION API
router.post('/register', verifyToken, async (req, res) => {
    try {
        const {
            blood_group,
            city,
            state,
            last_donation_date
        } = req.body;

        if (!blood_group || !city || !state) {
            return res.status(400).json({
                success: false,
                message: 'Please provide blood group, city and state'
            });
        }

        if (!validGroups.includes(blood_group)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid blood group'
            });
        }

        const [existing] = await db.query(
            'SELECT id FROM donors WHERE user_id = ?',
            [req.user.id]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Donor profile already exists'
            });
        }

        await db.query(
            `INSERT INTO donors
            (user_id, blood_group, city, state, last_donation_date)
            VALUES (?, ?, ?, ?, ?)`,
            [
                req.user.id,
                blood_group,
                city,
                state,
                last_donation_date || null
            ]
        );

        res.status(201).json({
            success: true,
            message: 'Donor registered successfully'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});


// DONOR SEARCH API
router.get('/search', async (req, res) => {
    try {
        const { blood_group, city } = req.query;

        if (blood_group && !validGroups.includes(blood_group)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid blood group'
            });
        }

        let sql = `
            SELECT
                u.full_name,
                d.blood_group,
                d.city,
                d.state
            FROM donors d
            JOIN users u ON u.id = d.user_id
            WHERE d.available = 1
        `;

        const values = [];

        if (blood_group) {
            sql += ' AND d.blood_group = ?';
            values.push(blood_group);
        }

        if (city) {
            sql += ' AND d.city LIKE ?';
            values.push(`%${city}%`);
        }

        const [donors] = await db.query(sql, values);

        res.status(200).json({
            success: true,
            count: donors.length,
            donors
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});


// ADMIN: GET ALL REGISTERED DONORS
router.get('/all', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const [donors] = await db.query(`
            SELECT
                d.id AS donor_id,
                u.id AS user_id,
                u.full_name,
                u.email,
                u.phone,
                d.blood_group,
                d.city,
                d.state,
                d.last_donation_date,
                d.available
            FROM donors d
            JOIN users u ON u.id = d.user_id
            ORDER BY d.id DESC
        `);

        res.status(200).json({
            success: true,
            count: donors.length,
            donors
        });

    } catch (error) {
        console.error('Admin donor list error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch donors'
        });
    }
});


// ADMIN: EDIT DONOR
router.put('/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const donorId = Number(req.params.id);

        const {
            blood_group,
            city,
            state,
            last_donation_date,
            available
        } = req.body;

        if (!Number.isInteger(donorId) || donorId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid donor ID'
            });
        }

        if (
            !validGroups.includes(blood_group) ||
            !city?.trim() ||
            !state?.trim() ||
            ![0, 1, true, false].includes(available)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please provide valid donor details'
            });
        }

        const [result] = await db.query(
            `UPDATE donors
             SET blood_group = ?,
                 city = ?,
                 state = ?,
                 last_donation_date = ?,
                 available = ?
             WHERE id = ?`,
            [
                blood_group,
                city.trim(),
                state.trim(),
                last_donation_date || null,
                available ? 1 : 0,
                donorId
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Donor not found'
            });
        }

        res.json({
            success: true,
            message: 'Donor updated successfully'
        });

    } catch (error) {
        console.error('Edit donor error:', error);
        res.status(500).json({
            success: false,
            message: 'Unable to update donor'
        });
    }
});


// ADMIN: DELETE DONOR PROFILE ONLY
router.delete('/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const donorId = Number(req.params.id);

        if (!Number.isInteger(donorId) || donorId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid donor ID'
            });
        }

        const [result] = await db.query(
            'DELETE FROM donors WHERE id = ?',
            [donorId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Donor not found'
            });
        }

        res.json({
            success: true,
            message: 'Donor profile deleted successfully'
        });

    } catch (error) {
        console.error('Delete donor error:', error);
        res.status(500).json({
            success: false,
            message: 'Unable to delete donor profile'
        });
    }
});

module.exports = router;
