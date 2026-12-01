
const express = require('express');
const db = require('../config/db');

const verifyToken = require('../middleware/authMiddleware');
const verifyAdmin = require('../middleware/adminMiddleware');

const router = express.Router();

const validGroups = [
    'A+', 'A-', 'B+', 'B-',
    'AB+', 'AB-', 'O+', 'O-'
];

// HOSPITAL AUTHENTICATION
const verifyHospital = async (req, res, next) => {
    try {
        if (!req.user || req.user.role !== 'hospital') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Hospital account only.'
            });
        }

        const [hospital] = await db.query(
            `SELECT hospitals.id, hospitals.verified
             FROM users
             INNER JOIN hospitals
             ON users.email = hospitals.email
             WHERE users.id = ?
             AND users.role = 'hospital'`,
            [req.user.id]
        );

        if (hospital.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Hospital profile not found.'
            });
        }

        req.hospitalId = hospital[0].id;
        next();

    } catch (error) {
        console.error('Hospital authentication error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to verify hospital account.'
        });
    }
};


// PUBLIC: GET VERIFIED HOSPITAL INVENTORY
router.get('/list', async (req, res) => {
    try {
        const [inventory] = await db.query(`
            SELECT
                blood_inventory.id,
                blood_inventory.hospital_id,
                hospitals.hospital_name,
                hospitals.city,
                blood_inventory.blood_group,
                blood_inventory.units,
                blood_inventory.updated_at
            FROM blood_inventory
            INNER JOIN hospitals
            ON blood_inventory.hospital_id = hospitals.id
            WHERE hospitals.verified = 1
            ORDER BY hospitals.hospital_name, blood_inventory.blood_group
        `);

        res.json({
            success: true,
            count: inventory.length,
            inventory
        });

    } catch (error) {
        console.error('Inventory fetch error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch blood inventory.'
        });
    }
});


// ADMIN: GET ALL INVENTORY
router.get('/all', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const [inventory] = await db.query(`
            SELECT
                blood_inventory.id,
                blood_inventory.hospital_id,
                hospitals.hospital_name,
                hospitals.city,
                blood_inventory.blood_group,
                blood_inventory.units,
                blood_inventory.updated_at
            FROM blood_inventory
            INNER JOIN hospitals
            ON blood_inventory.hospital_id = hospitals.id
            ORDER BY hospitals.hospital_name, blood_inventory.blood_group
        `);

        res.json({
            success: true,
            count: inventory.length,
            inventory
        });

    } catch (error) {
        console.error('Admin inventory error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch inventory.'
        });
    }
});


// ADMIN: ADD INVENTORY
router.post('/add', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { hospital_id, blood_group, units } = req.body;

        const hospitalId = Number(hospital_id);
        const stockUnits = Number(units);

        if (
            !Number.isInteger(hospitalId) ||
            hospitalId <= 0 ||
            !validGroups.includes(blood_group) ||
            !Number.isInteger(stockUnits) ||
            stockUnits < 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please provide valid hospital, blood group and units.'
            });
        }

        const [hospital] = await db.query(
            'SELECT id FROM hospitals WHERE id = ?',
            [hospitalId]
        );

        if (hospital.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Hospital not found.'
            });
        }

        const [existing] = await db.query(
            `SELECT id FROM blood_inventory
             WHERE hospital_id = ? AND blood_group = ?`,
            [hospitalId, blood_group]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'This blood group already exists. Please update its stock.'
            });
        }

        await db.query(
            `INSERT INTO blood_inventory
             (hospital_id, blood_group, units)
             VALUES (?, ?, ?)`,
            [hospitalId, blood_group, stockUnits]
        );

        res.status(201).json({
            success: true,
            message: 'Blood inventory added successfully.'
        });

    } catch (error) {
        console.error('Add inventory error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to add blood inventory.'
        });
    }
});


// HOSPITAL: ADD OWN INVENTORY
router.post('/hospital/add', verifyToken, verifyHospital, async (req, res) => {
    try {
        const { blood_group, units } = req.body;
        const stockUnits = Number(units);

        if (
            !validGroups.includes(blood_group) ||
            !Number.isInteger(stockUnits) ||
            stockUnits < 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid blood group and units.'
            });
        }

        const [existing] = await db.query(
            `SELECT id FROM blood_inventory
             WHERE hospital_id = ? AND blood_group = ?`,
            [req.hospitalId, blood_group]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'This blood group already exists. Please update its stock.'
            });
        }

        await db.query(
            `INSERT INTO blood_inventory
             (hospital_id, blood_group, units)
             VALUES (?, ?, ?)`,
            [req.hospitalId, blood_group, stockUnits]
        );

        res.status(201).json({
            success: true,
            message: 'Your blood inventory has been added successfully.'
        });

    } catch (error) {
        console.error('Hospital add inventory error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to add blood inventory.'
        });
    }
});


// HOSPITAL: UPDATE OWN INVENTORY
router.put('/hospital/:id', verifyToken, verifyHospital, async (req, res) => {
    try {
        const inventoryId = Number(req.params.id);
        const { blood_group, units } = req.body;
        const stockUnits = Number(units);

        if (
            !Number.isInteger(inventoryId) ||
            inventoryId <= 0 ||
            !validGroups.includes(blood_group) ||
            !Number.isInteger(stockUnits) ||
            stockUnits < 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please provide valid inventory details.'
            });
        }

        const [record] = await db.query(
            `SELECT id FROM blood_inventory
             WHERE id = ? AND hospital_id = ?`,
            [inventoryId, req.hospitalId]
        );

        if (record.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Inventory record not found.'
            });
        }

        const [duplicate] = await db.query(
            `SELECT id FROM blood_inventory
             WHERE hospital_id = ?
             AND blood_group = ?
             AND id != ?`,
            [req.hospitalId, blood_group, inventoryId]
        );

        if (duplicate.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'This blood group already has an inventory record.'
            });
        }

        await db.query(
            `UPDATE blood_inventory
             SET blood_group = ?, units = ?
             WHERE id = ? AND hospital_id = ?`,
            [blood_group, stockUnits, inventoryId, req.hospitalId]
        );

        res.json({
            success: true,
            message: 'Blood inventory updated successfully.'
        });

    } catch (error) {
        console.error('Hospital update inventory error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to update blood inventory.'
        });
    }
});


// HOSPITAL: DELETE OWN INVENTORY
router.delete('/hospital/:id', verifyToken, verifyHospital, async (req, res) => {
    try {
        const inventoryId = Number(req.params.id);

        if (!Number.isInteger(inventoryId) || inventoryId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid inventory ID.'
            });
        }

        const [result] = await db.query(
            `DELETE FROM blood_inventory
             WHERE id = ? AND hospital_id = ?`,
            [inventoryId, req.hospitalId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Inventory record not found.'
            });
        }

        res.json({
            success: true,
            message: 'Blood inventory deleted successfully.'
        });

    } catch (error) {
        console.error('Hospital delete inventory error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to delete blood inventory.'
        });
    }
});


// ADMIN: UPDATE INVENTORY
router.put('/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const inventoryId = Number(req.params.id);
        const { hospital_id, blood_group, units } = req.body;

        const hospitalId = Number(hospital_id);
        const stockUnits = Number(units);

        if (
            !Number.isInteger(inventoryId) ||
            inventoryId <= 0 ||
            !Number.isInteger(hospitalId) ||
            hospitalId <= 0 ||
            !validGroups.includes(blood_group) ||
            !Number.isInteger(stockUnits) ||
            stockUnits < 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please provide valid inventory details.'
            });
        }

        const [hospital] = await db.query(
            'SELECT id FROM hospitals WHERE id = ?',
            [hospitalId]
        );

        if (hospital.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Hospital not found.'
            });
        }

        const [existing] = await db.query(
            `SELECT id FROM blood_inventory
             WHERE hospital_id = ?
             AND blood_group = ?
             AND id != ?`,
            [hospitalId, blood_group, inventoryId]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'This hospital already has an entry for this blood group.'
            });
        }

        const [result] = await db.query(
            `UPDATE blood_inventory
             SET hospital_id = ?, blood_group = ?, units = ?
             WHERE id = ?`,
            [hospitalId, blood_group, stockUnits, inventoryId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Inventory record not found.'
            });
        }

        res.json({
            success: true,
            message: 'Blood inventory updated successfully.'
        });

    } catch (error) {
        console.error('Update inventory error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to update blood inventory.'
        });
    }
});


// ADMIN: DELETE INVENTORY
router.delete('/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const inventoryId = Number(req.params.id);

        if (!Number.isInteger(inventoryId) || inventoryId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid inventory ID.'
            });
        }

        const [result] = await db.query(
            'DELETE FROM blood_inventory WHERE id = ?',
            [inventoryId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Inventory record not found.'
            });
        }

        res.json({
            success: true,
            message: 'Inventory deleted successfully.'
        });

    } catch (error) {
        console.error('Delete inventory error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to delete blood inventory.'
        });
    }
});

module.exports = router;
