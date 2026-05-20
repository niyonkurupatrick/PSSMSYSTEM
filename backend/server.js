const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Import the database connection to ensure it tests on startup
const db = require('./config/db'); 

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// 1. Connection Test Route (Health Check)
app.get('/test-connection', (req, res) => {
    res.json({ message: "Backend is reachable!" });
});

// 2. Main Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/parking', require('./routes/parkingRoutes'));

// 3. 404 Handler (For routes that don't exist)
app.use((req, res, next) => {
    res.status(404).json({ error: "API Route not found" });
});

// 4. Global Error Handler (Catches any server crashes)
app.use((err, req, res, next) => {
    console.error("Server Error Stack:", err.stack);
    res.status(500).json({ 
        error: "Internal Server Error",
        details: err.message 
    });
});

// Server Listening
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`-------------------------------------------`);
    console.log(`🚀 SmartPark Server running on port ${PORT}`);
    console.log(`🔗 API Base URL: http://localhost:${PORT}/api`);
    console.log(`-------------------------------------------`);
});