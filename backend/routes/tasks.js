const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const { startCall } = require('../twilio');

// GET all tasks
router.get('/', async (req, res) => {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create task and immediately start call
router.post('/', async (req, res) => {
  try {
    const { description, phoneNumber, businessName } = req.body;
    if (!description || !phoneNumber) {
      return res.status(400).json({ error: 'description and phoneNumber are required' });
    }

    const task = new Task({ description, phoneNumber, businessName });
    await task.save();

    // kick off the call (non-blocking)
    startCall(task).catch(err => console.error('Call start error:', err));

    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single task
router.get('/:id', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Not found' });
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
