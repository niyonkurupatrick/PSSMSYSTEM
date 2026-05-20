const db = require('../config/db');
const bcrypt = require('bcryptjs');

// --- 1. ADMIN AUTHENTICATION ---
exports.signup = async (req, res) => {
    const { username, password } = req.body;
    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        await db.query('INSERT INTO Admin (username, password) VALUES (?, ?)', [username, hashedPassword]);
        res.status(201).json({ message: "Admin registered successfully" });
    } catch (err) {
        console.error("Signup Error:", err);
        res.status(500).json({ error: "Registration failed" });
    }
};

// --- 2. PARKING OPERATIONS (CRUD) ---

// INSERT: Add Parking Entry
exports.addRecord = async (req, res) => {
    const { PlateNumber, SlotNumber, DriverName, PhoneNumber } = req.body;
    try {
        const finalTime = new Date().toISOString().slice(0, 19).replace('T', ' ');
        await db.query(
            'INSERT IGNORE INTO car (PlateNumber, DriverName, PhoneNumber) VALUES (?, ?, ?)', 
            [PlateNumber, DriverName || 'Unknown', PhoneNumber || 'N/A']
        );
        const [slotCheck] = await db.query('SELECT SlotStatus FROM ParkingSlot WHERE SlotNumber = ?', [SlotNumber]);
        if (slotCheck.length > 0 && slotCheck[0].SlotStatus === 'Occupied') {
            return res.status(400).json({ error: "This slot is already taken!" });
        }
        await db.query('INSERT INTO ParkingRecord (PlateNumber, SlotNumber, EntryTime) VALUES (?, ?, ?)', [PlateNumber, SlotNumber, finalTime]);
        await db.query('UPDATE ParkingSlot SET SlotStatus = "Occupied" WHERE SlotNumber = ?', [SlotNumber]);
        res.status(201).json({ message: "Entry Recorded successfully" });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || "Database Insert Failed" });
    }
};

// RETRIEVE: Get all records
exports.getRecords = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM ParkingRecord ORDER BY RecordID DESC');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// RETRIEVE: Get Active Vehicles (For Payment Page Dropdown)
exports.getActiveVehicles = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM ParkingRecord WHERE ExitTime IS NULL ORDER BY EntryTime ASC');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: "Could not fetch active vehicles" });
    }
};

// RETRIEVE: Get all slots
exports.getSlots = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM ParkingSlot');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: "Could not fetch slots" });
    }
};

// UPDATE: Process Car Exit & Calculate Payment
exports.updateRecord = async (req, res) => {
    const { id } = req.params;
    const exit = new Date();
    const ExitTime = exit.toISOString().slice(0, 19).replace('T', ' ');
    try {
        const [record] = await db.query('SELECT * FROM ParkingRecord WHERE RecordID = ?', [id]);
        if (record.length === 0) return res.status(404).json({ error: "Record not found" });

        const entry = new Date(record[0].EntryTime);
        const hours = Math.ceil((exit - entry) / (1000 * 60 * 60));
        const amount = (hours > 0 ? hours : 1) * 500;

        await db.query('UPDATE ParkingRecord SET ExitTime = ?, Duration = ? WHERE RecordID = ?', [ExitTime, `${hours} hours`, id]);
        await db.query('UPDATE ParkingSlot SET SlotStatus = "Available" WHERE SlotNumber = ?', [record[0].SlotNumber]);
        await db.query('INSERT INTO Payment (RecordID, AmountPaid) VALUES (?, ?)', [id, amount]);
        res.json({ message: "Update successful", amountPaid: amount });
    } catch (err) {
        res.status(500).json({ error: "Update failed" });
    }
};

// DELETE: Remove record
exports.deleteRecord = async (req, res) => {
    try {
        await db.query('DELETE FROM ParkingRecord WHERE RecordID = ?', [req.params.id]);
        res.json({ message: "Record Deleted" });
    } catch (err) {
        res.status(500).json({ error: "Delete failed" });
    }
};

// --- 3. REPORTING OPERATIONS ---
exports.getReportData = async (req, res) => {
    try {
        const [records] = await db.query(`
            SELECT pr.RecordID, pr.PlateNumber, pr.SlotNumber, pr.EntryTime, pr.ExitTime, pr.Duration, pay.AmountPaid, pay.PaymentDate
            FROM ParkingRecord pr LEFT JOIN Payment pay ON pr.RecordID = pay.RecordID ORDER BY pr.EntryTime DESC
        `);
        const [revenueRes] = await db.query('SELECT SUM(AmountPaid) as totalRevenue FROM Payment');
        const [slotStats] = await db.query('SELECT SlotStatus FROM ParkingSlot');
        const summary = {
            totalCars: records.length,
            totalRevenue: revenueRes[0].totalRevenue || 0,
            occupiedSlots: slotStats.filter(s => s.SlotStatus === 'Occupied').length,
            availableSlots: slotStats.filter(s => s.SlotStatus === 'Available').length
        };
        res.json({ records, summary });
    } catch (err) {
        res.status(500).json({ error: "Failed to generate report" });
    }
};