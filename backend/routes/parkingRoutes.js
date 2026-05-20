const express = require('express');
const router = express.Router();
const parkingCtrl = require('../controllers/parkingController');

// --- PARKING RECORDS (CRUD) ---

// Create: Insert operation for forms
router.post('/records', parkingCtrl.addRecord);

// Retrieve: Get all records for main table
router.get('/records', parkingCtrl.getRecords);

// Retrieve: Get ONLY active vehicles (for Payment dropdown)
router.get('/active-vehicles', parkingCtrl.getActiveVehicles);

// Update: Modify existing records (StockOut requirement/Exit Processing)
router.put('/records/:id', parkingCtrl.updateRecord);

// Delete: Remove records (StockOut requirement)
router.delete('/records/:id', parkingCtrl.deleteRecord);


// --- PARKING SLOTS ---

// Retrieve: Get availability for the Slots page
router.get('/slots', parkingCtrl.getSlots);


// --- REPORTS & PAYMENTS ---

// Retrieve: Get all consolidated report data (Activities + Summaries)
router.get('/reports', parkingCtrl.getReportData);


module.exports = router;