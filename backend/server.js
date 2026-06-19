require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const http = require('http');
const { WebSocketServer } = require('ws');
const twilio = require('twilio');
const { handleSession } = require('./twilio');
const Task = require('./models/Task');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB error:', err));

// --- REST routes ---
app.use('/tasks', require('./routes/tasks'));

// TwiML: Twilio fetches this when the call connects
// Responds with ConversationRelay config pointing to our WebSocket
app.post('/twiml/:taskId', (req, res) => {
  const { taskId } = req.params;
  const wsUrl = process.env.PUBLIC_URL.replace(/^https/, 'wss') + `/ws/${taskId}`;

  const VoiceResponse = twilio.twiml.VoiceResponse;
  const response = new VoiceResponse();
  const connect = response.connect();
  connect.conversationRelay({
    url: wsUrl,
    language: 'he-IL',
    ttsProvider: 'azure',
    voice: 'he-IL-HilaNeural',
    transcriptionProvider: 'deepgram',
    speechModel: 'nova-2',
    interruptible: 'true',
    welcomeGreeting: 'שלום, מתחבר...'
  });

  res.type('text/xml').send(response.toString());
});

// Twilio status callback — update task status
app.post('/twilio-status/:taskId', async (req, res) => {
  const { CallStatus } = req.body;
  const task = await Task.findById(req.params.taskId);
  if (task) {
    if (CallStatus === 'completed' && task.status === 'calling') {
      task.status = 'completed';
      if (!task.result) task.result = 'השיחה הסתיימה';
      await task.save();
    } else if (['failed', 'busy', 'no-answer', 'canceled'].includes(CallStatus)) {
      task.status = 'failed';
      task.result = `שיחה נכשלה: ${CallStatus}`;
      await task.save();
    }
  }
  res.sendStatus(200);
});

app.get('/health', (_, res) => res.json({ ok: true }));

// --- WebSocket server (shares the same HTTP port) ---
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws, req) => {
  // URL format: /ws/<taskId>
  const taskId = req.url.split('/').pop();
  console.log(`WS connected for task ${taskId}`);
  handleSession(ws, taskId);
});

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
