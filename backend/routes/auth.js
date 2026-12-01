
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');

const router = express.Router();


// USER REGISTRATION API
router.post('/register', async (req, res) => {
    let connection;

    try {
        const {
            full_name,
            email,
            phone,
            password,
            role,
            blood_group,
            city,
            state,
            hospital_name,
            address
        } = req.body;

        // Required common fields
        if (!full_name || !email || !phone || !password || !role) {
            return res.status(400).json({
                success: false,
                message: 'Please fill all required fields'
            });
        }

        const validRoles = ['donor', 'hospital'];

        if (!validRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid user role'
            });
        }

        const cleanName = full_name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanPhone = phone.trim();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid email address'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 8 characters'
            });
        }

        if (role === 'donor') {
            const validBloodGroups = [
                'A+', 'A-', 'B+', 'B-',
                'AB+', 'AB-', 'O+', 'O-'
            ];

            if (!validBloodGroups.includes(blood_group)) {
                return res.status(400).json({
                    success: false,
                    message: 'Please select a valid blood group'
                });
            }
        }

        if (role === 'hospital' && !hospital_name?.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Hospital name is required'
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();

        // Check existing user email
        const [existing] = await connection.execute(
            'SELECT id FROM users WHERE email = ?',
            [cleanEmail]
        );

        if (existing.length > 0) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: 'Email already registered'
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user account
        const [userResult] = await connection.execute(
            `INSERT INTO users
            (full_name, email, phone, password_hash, role)
            VALUES (?, ?, ?, ?, ?)`,
            [
                cleanName,
                cleanEmail,
                cleanPhone,
                hashedPassword,
                role
            ]
        );

        const userId = userResult.insertId;

        // Create donor profile
        if (role === 'donor') {
            await connection.execute(
                `INSERT INTO donors
                (user_id, blood_group, city, state, available)
                VALUES (?, ?, ?, ?, ?)`,
                [
                    userId,
                    blood_group,
                    city?.trim() || null,
                    state?.trim() || null,
                    1
                ]
            );
        }

        // Create hospital profile
        if (role === 'hospital') {
            await connection.execute(
                `INSERT INTO hospitals
                (hospital_name, email, phone, address, city, state, verified)
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    hospital_name.trim(),
                    cleanEmail,
                    cleanPhone,
                    address?.trim() || null,
                    city?.trim() || null,
                    state?.trim() || null,
                    0
                ]
            );
        }

        await connection.commit();

        res.status(201).json({
            success: true,
            message: 'Registration successful',
            userId: userId,
            role: role
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error('Registration error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'This email or record is already registered'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Server error during registration'
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});


// USER LOGIN API
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: 'Email and password are required'
            });
        }

        const [users] = await db.execute(
            `SELECT id, full_name, email, password_hash, role
             FROM users WHERE email = ?`,
            [email.trim().toLowerCase()]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const user = users[0];

        const isMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isMatch) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const token = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '1d'
            }
        );

        res.json({
            message: 'Login successful',
            token: token,
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error('Login error:', error);

        res.status(500).json({
            message: 'Server error'
        });
    }
});


// PROTECTED USER PROFILE API
router.get('/profile', verifyToken, async (req, res) => {
    try {
        const [users] = await db.execute(
            `SELECT id, full_name, email, phone, role
             FROM users WHERE id = ?`,
            [req.user.id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            message: 'Profile fetched successfully',
            user: users[0]
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});


// DONOR PROFILE API
router.get('/donor-profile', verifyToken, async (req, res) => {
    try {
        if (req.user.role !== 'donor') {
            return res.status(403).json({
                success: false,
                message: 'Only donors can access this profile'
            });
        }

        const [donors] = await db.execute(
            `SELECT
                users.id,
                users.full_name,
                users.email,
                users.phone,
                donors.blood_group,
                donors.city,
                donors.state,
                donors.last_donation_date,
                donors.available
            FROM users
            INNER JOIN donors ON users.id = donors.user_id
            WHERE users.id = ?`,
            [req.user.id]
        );

        if (donors.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Donor profile not found'
            });
        }

        res.json({
            success: true,
            message: 'Donor profile fetched successfully',
            donor: donors[0]
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});


// UPDATE DONOR PROFILE API
router.put('/donor-profile', verifyToken, async (req, res) => {
    try {
        if (req.user.role !== 'donor') {
            return res.status(403).json({
                success: false,
                message: 'Only donors can update this profile'
            });
        }

        const {
            blood_group,
            city,
            state,
            last_donation_date,
            available
        } = req.body;

        const validBloodGroups = [
            'A+', 'A-', 'B+', 'B-',
            'AB+', 'AB-', 'O+', 'O-'
        ];

        if (!validBloodGroups.includes(blood_group)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid blood group'
            });
        }

        if (
            available !== undefined &&
            ![0, 1].includes(available)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Available must be 0 or 1'
            });
        }

        const [result] = await db.execute(
            `UPDATE donors
             SET blood_group = ?,
                 city = ?,
                 state = ?,
                 last_donation_date = ?,
                 available = ?
             WHERE user_id = ?`,
            [
                blood_group,
                city || null,
                state || null,
                last_donation_date || null,
                available === undefined ? 1 : available,
                req.user.id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Donor profile not found'
            });
        }

        res.json({
            success: true,
            message: 'Donor profile updated successfully'
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

module.exports = router;
