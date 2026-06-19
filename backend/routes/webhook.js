const express = require('express');
const router = express.Router();
const Task = require('../models/Task');

// Vapi sends events here during and after each call
router.post('/', async (req, res) => {
  const event = req.body;
  const callId = event?.call?.id;

  if (!callId) return res.sendStatus(200);

  const task = await Task.findOne({ vapiCallId: callId });
  if (!task) return res.sendStatus(200);

  if (event.message?.type === 'transcript') {
    const { role, transcript } = event.message;
    task.transcript.push({ role, content: transcript });
    await task.save();
  }

  if (event.message?.type === 'end-of-call-report') {
    const summary = event.message.summary || '';
    task.status = summary.toLowerCase().includes('fail') ? 'failed' : 'completed';
    task.result = summary;
    if (event.message.transcript) {
      task.transcript = event.message.transcript.map(t => ({
        role: t.role,
        content: t.message
      }));
    }
    await task.save();
  }

  res.sendStatus(200);
});

module.exports = router;
