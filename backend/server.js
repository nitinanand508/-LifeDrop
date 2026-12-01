
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const db = require("./config/db");

const authRoutes = require("./routes/auth");
const donorRoutes = require("./routes/donor");
const requestRoutes = require("./routes/request");
const hospitalRoutes = require("./routes/hospital");
const inventoryRoutes = require("./routes/inventory");
const adminRoutes = require("./routes/admin");

const app = express();

app.use(cors());
app.use(express.json());

// AUTH ROUTES
app.use("/api/auth", authRoutes);

// DONOR ROUTES
app.use("/api/donors", donorRoutes);

// BLOOD REQUEST ROUTES
app.use("/api/requests", requestRoutes);

// HOSPITAL ROUTES
app.use("/api/hospitals", hospitalRoutes);

// INVENTORY ROUTES
app.use("/api/inventory", inventoryRoutes);

// ADMIN ROUTES
app.use("/api/admin", adminRoutes);

// Home route
app.get("/", (req, res) => {
    res.send("Welcome to LifeDrop Blood Management System!");
});

// Backend health check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "LifeDrop Backend is running successfully!"
    });
});

// MySQL database connection test
app.get("/api/db-test", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT DATABASE() AS database_name"
        );

        res.json({
            success: true,
            message: "MySQL connected successfully!",
            database: rows[0].database_name
        });

    } catch (error) {
        console.error("Database error:", error.message);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`LifeDrop server running at http://localhost:${PORT}`);
});
