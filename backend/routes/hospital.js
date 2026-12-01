
const express = require('express');
const db = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');
const verifyAdmin = require('../middleware/adminMiddleware');

const router = express.Router();


// HOSPITAL AUTHENTICATION
// Finds the hospital linked to the logged-in hospital user's email.
const verifyHospital = async (req, res, next) => {
    try {
        if (!req.user || req.user.role !== 'hospital') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Hospital account only.'
            });
        }

        const [users] = await db.query(
            'SELECT email FROM users WHERE id = ? AND role = ?',
            [req.user.id, 'hospital']
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Hospital user not found'
            });
        }

        const [hospitals] = await db.query(
            'SELECT * FROM hospitals WHERE email = ? LIMIT 1',
            [users[0].email]
        );

        if (hospitals.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Hospital profile not found'
            });
        }

        req.hospital = hospitals[0];
        next();

    } catch (error) {
        console.error('Hospital authentication error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to verify hospital account'
        });
    }
};


// PUBLIC: GET ALL VERIFIED HOSPITALS
router.get('/list', async (req, res) => {
    try {
        const [hospitals] = await db.query(
            `SELECT id, hospital_name, email, phone, address, city, state
             FROM hospitals
             WHERE verified = 1
             ORDER BY hospital_name ASC`
        );

        res.status(200).json({
            success: true,
            count: hospitals.length,
            hospitals
        });

    } catch (error) {
        console.error('Hospital list error:', error);
        res.status(500).json({
            success: false,
            message: 'Unable to fetch hospitals'
        });
    }
});


// HOSPITAL: DASHBOARD STATISTICS
router.get('/my-dashboard', verifyToken, verifyHospital, async (req, res) => {
    try {
        const hospitalId = req.hospital.id;

        const [[inventoryStats]] = await db.query(
            `SELECT
                COUNT(*) AS inventory_items,
                COALESCE(SUM(units), 0) AS total_blood_units
             FROM blood_inventory
             WHERE hospital_id = ?`,
            [hospitalId]
        );

        const [[requestStats]] = await db.query(
            `SELECT
                COUNT(*) AS total_requests,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_requests,
                SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved_requests,
                SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected_requests
             FROM blood_requests
             WHERE hospital_id = ?`,
            [hospitalId]
        );

        res.status(200).json({
            success: true,
            hospital: {
                id: req.hospital.id,
                hospital_name: req.hospital.hospital_name,
                email: req.hospital.email,
                city: req.hospital.city,
                verified: req.hospital.verified
            },
            stats: {
                inventory_items: Number(inventoryStats.inventory_items),
                total_blood_units: Number(inventoryStats.total_blood_units),
                total_requests: Number(requestStats.total_requests),
                pending_requests: Number(requestStats.pending_requests || 0),
                approved_requests: Number(requestStats.approved_requests || 0),
                rejected_requests: Number(requestStats.rejected_requests || 0)
            }
        });

    } catch (error) {
        console.error('Hospital dashboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Unable to fetch hospital dashboard'
        });
    }
});


// HOSPITAL: GET OWN PROFILE
router.get('/my-profile', verifyToken, verifyHospital, async (req, res) => {
    res.status(200).json({
        success: true,
        hospital: req.hospital
    });
});


// HOSPITAL: UPDATE OWN PROFILE
// Email is not editable here because it links the user and hospital records.
router.put('/my-profile', verifyToken, verifyHospital, async (req, res) => {
    try {
        const allowedFields = [
            'hospital_name',
            'phone',
            'address',
            'city',
            'state'
        ];

        const updates = [];
        const values = [];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                const value = String(req.body[field]).trim();

                if (!value) {
                    return res.status(400).json({
                        success: false,
                        message: `${field} cannot be empty`
                    });
                }

                updates.push(`${field} = ?`);
                values.push(value);
            }
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide at least one field to update'
            });
        }

        values.push(req.hospital.id);

        await db.query(
            `UPDATE hospitals SET ${updates.join(', ')} WHERE id = ?`,
            values
        );

        res.status(200).json({
            success: true,
            message: 'Hospital profile updated successfully'
        });

    } catch (error) {
        console.error('Hospital profile update error:', error);
        res.status(500).json({
            success: false,
            message: 'Unable to update hospital profile'
        });
    }
});


// HOSPITAL: GET OWN BLOOD INVENTORY
router.get('/my-inventory', verifyToken, verifyHospital, async (req, res) => {
    try {
        const [inventory] = await db.query(
            `SELECT id, hospital_id, blood_group, units, updated_at
             FROM blood_inventory
             WHERE hospital_id = ?
             ORDER BY blood_group ASC`,
            [req.hospital.id]
        );

        res.status(200).json({
            success: true,
            count: inventory.length,
            inventory
        });

    } catch (error) {
        console.error('Hospital inventory error:', error);
        res.status(500).json({
            success: false,
            message: 'Unable to fetch hospital inventory'
        });
    }
});


// HOSPITAL: GET OWN BLOOD REQUESTS
router.get('/my-requests', verifyToken, verifyHospital, async (req, res) => {
    try {
        const [requests] = await db.query(
            `SELECT
                br.id,
                br.user_id,
                br.hospital_id,
                br.blood_group,
                br.units,
                br.required_by,
                br.status,
                br.created_at,
                u.full_name AS requester_name,
                u.email AS requester_email,
                u.phone AS requester_phone
             FROM blood_requests br
             LEFT JOIN users u ON br.user_id = u.id
             WHERE br.hospital_id = ?
             ORDER BY br.created_at DESC`,
            [req.hospital.id]
        );

        res.status(200).json({
            success: true,
            count: requests.length,
            requests
        });

    } catch (error) {
        console.error('Hospital requests error:', error);
        res.status(500).json({
            success: false,
            message: 'Unable to fetch hospital requests'
        });
    }
});


// ADMIN: GET ALL HOSPITALS
router.get('/all', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const [hospitals] = await db.query(
            `SELECT id, hospital_name, email, phone, address, city, state, verified
             FROM hospitals
             ORDER BY id DESC`
        );

        res.status(200).json({
            success: true,
            count: hospitals.length,
            hospitals
        });

    } catch (error) {
        console.error('Admin hospital list error:', error);
        res.status(500).json({
            success: false,
            message: 'Unable to fetch hospitals'
        });
    }
});


// ADMIN: VERIFY OR UNVERIFY HOSPITAL
router.put('/:id/verify', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const hospitalId = Number(req.params.id);
        const { verified } = req.body;

        if (!Number.isInteger(hospitalId) || hospitalId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid hospital ID'
            });
        }

        if (verified !== 0 && verified !== 1 &&
            verified !== true && verified !== false) {
            return res.status(400).json({
                success: false,
                message: 'Verified must be true or false'
            });
        }

        const [result] = await db.query(
            'UPDATE hospitals SET verified = ? WHERE id = ?',
            [verified ? 1 : 0, hospitalId]
        );

        if (result.affectedRows === 0) {
            const [existing] = await db.query(
                'SELECT id FROM hospitals WHERE id = ?',
                [hospitalId]
            );

            if (existing.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Hospital not found'
                });
            }
        }

        res.status(200).json({
            success: true,
            message: verified ? 'Hospital verified successfully' : 'Hospital unverified successfully'
        });

    } catch (error) {
        console.error('Hospital verification error:', error);
        res.status(500).json({
            success: false,
            message: error.sqlMessage || 'Unable to update hospital verification'
        });
    }
});


// ADMIN: EDIT HOSPITAL DETAILS
router.put('/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const hospitalId = Number(req.params.id);

        if (!Number.isInteger(hospitalId) || hospitalId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid hospital ID'
            });
        }

        const allowedFields = [
            'hospital_name',
            'email',
            'phone',
            'address',
            'city',
            'state'
        ];

        const updates = [];
        const values = [];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                const value = String(req.body[field]).trim();

                if (!value) {
                    return res.status(400).json({
                        success: false,
                        message: `${field} cannot be empty`
                    });
                }

                updates.push(`${field} = ?`);
                values.push(value);
            }
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide at least one field to update'
            });
        }

        values.push(hospitalId);

        const [result] = await db.query(
            `UPDATE hospitals SET ${updates.join(', ')} WHERE id = ?`,
            values
        );

        if (result.affectedRows === 0) {
            const [existing] = await db.query(
                'SELECT id FROM hospitals WHERE id = ?',
                [hospitalId]
            );

            if (existing.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Hospital not found'
                });
            }
        }

        res.status(200).json({
            success: true,
            message: 'Hospital details updated successfully'
        });

    } catch (error) {
        console.error('Hospital update error:', error);
        res.status(500).json({
            success: false,
            message: error.sqlMessage || 'Unable to update hospital'
        });
    }
});


// ADMIN: DELETE HOSPITAL
router.delete('/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const hospitalId = Number(req.params.id);

        if (!Number.isInteger(hospitalId) || hospitalId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid hospital ID'
            });
        }

        const [result] = await db.query(
            'DELETE FROM hospitals WHERE id = ?',
            [hospitalId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Hospital not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Hospital deleted successfully'
        });

    } catch (error) {
        console.error('Hospital delete error:', error);
        res.status(500).json({
            success: false,
            message: 'Unable to delete hospital. It may have existing blood requests linked to it.'
        });
    }
});


module.exports = router;
