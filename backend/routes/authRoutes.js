const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/db');

// ADMIN SIGNUP
router.post('/signup', async (req, res) => {
    const { username, password } = req.body;

    // 1. Basic Validation
    if (!username || !password) {
        return res.status(400).json({ error: "Username and password are required" });
    }

    try {
        // 2. Check if username already exists
        const [existingUser] = await db.query('SELECT * FROM Users WHERE username = ?', [username]);
        if (existingUser.length > 0) {
            return res.status(400).json({ error: "Username is already taken" });
        }

        // 3. Hash the password (Strong Encryption requirement)
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // 4. Insert into Database
        await db.query('INSERT INTO Users (username, password) VALUES (?, ?)', [username, hashedPassword]);

        res.status(201).json({ message: "Admin account created successfully" });
    } catch (err) {
        console.error("Signup Database Error:", err);
        res.status(500).json({ error: "Internal server error during registration" });
    }
});

// ADMIN LOGIN (Adding this here to complete your Auth routes)
router.post('/login', async (req, res) => {
    const { username, password } = req.body;

    try {
        const [users] = await db.query('SELECT * FROM Users WHERE username = ?', [username]);
        
        if (users.length === 0) {
            return res.status(401).json({ error: "Invalid username or password" });
        }

        const user = users[0];
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({ error: "Invalid username or password" });
        }

        res.status(200).json({ 
            message: "Login successful", 
            user: { id: user.UserID, username: user.username } 
        });
    } catch (err) {
        console.error("Login Database Error:", err);
        res.status(500).json({ error: "Internal server error during login" });
    }
});

module.exports = router;