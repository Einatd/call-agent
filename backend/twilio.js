const twilio = require('twilio');
const Anthropic = require('@anthropic-ai/sdk');
const Task = require('./models/Task');

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
const anthropic = new Anthropic();

const SYSTEM_PROMPT = `אתה סוכן טלפוני אוטומטי שמבצע שיחות בשם המשתמש.
המשימה שלך מופיעה בתחילת השיחה.

כללים:
- דבר עברית בצורה טבעית, נימוסית וענינית. משפטים קצרים.
- כשיש תפריט אוטומטי (IVR) - הקשב ובחר את האפשרות המתאימה
- כשמגיע אדם - הצג את עצמך בקצרה ועבור לעניין
- קבל אישור לפני שאתה מסיים את השיחה
- כשסיימת - אמור "תודה רבה, להתראות" וסיים

אל תמציא מידע שלא ניתן לך. אם לא הצלחת - הסבר למה.`;

// Start an outbound call via Twilio
async function startCall(task) {
  const twimlUrl = `${process.env.PUBLIC_URL}/twiml/${task._id}`;
  const statusUrl = `${process.env.PUBLIC_URL}/twilio-status/${task._id}`;

  const call = await client.calls.create({
    to: task.phoneNumber,
    from: process.env.TWILIO_PHONE_NUMBER,
    url: twimlUrl,
    statusCallback: statusUrl,
    statusCallbackMethod: 'POST',
    statusCallbackEvent: ['initiated', 'answered', 'completed']
  });

  task.vapiCallId = call.sid;
  task.status = 'calling';
  await task.save();

  return call;
}

// Handle a ConversationRelay WebSocket session for one call
async function handleSession(ws, taskId) {
  const task = await Task.findById(taskId);
  if (!task) { ws.close(); return; }

  const history = [
    { role: 'user', content: `המשימה: ${task.description}\nעסק: ${task.businessName || 'לא צוין'}` }
  ];

  ws.on('message', async (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    // ConversationRelay sends { type: 'prompt', voicePrompt: '...' } when STT finishes
    if (msg.type !== 'prompt') return;

    const userText = msg.voicePrompt;
    if (!userText) return;

    // Save to transcript
    task.transcript.push({ role: 'user', content: userText });
    await task.save();

    try {
      history.push({ role: 'user', content: userText });

      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 300,
        system: SYSTEM_PROMPT,
        messages: history
      });

      const reply = response.content[0].text;
      history.push({ role: 'assistant', content: reply });

      task.transcript.push({ role: 'assistant', content: reply });
      await task.save();

      // Send text back to ConversationRelay → spoken via TTS
      ws.send(JSON.stringify({ type: 'text', token: reply, last: true }));

      // If Claude said goodbye, end the call after a short delay
      if (/להתראות|שלום|bye/i.test(reply)) {
        setTimeout(() => ws.send(JSON.stringify({ type: 'end' })), 2000);
      }
    } catch (err) {
      console.error('Claude error:', err.message);
      ws.send(JSON.stringify({ type: 'text', token: 'מצטער, אירעה שגיאה. אנסה שוב.', last: true }));
    }
  });

  ws.on('close', async () => {
    if (task.status === 'calling') {
      // summarize result from transcript if not yet set
      const lastAssistant = [...task.transcript].reverse().find(t => t.role === 'assistant');
      task.result = lastAssistant?.content || 'השיחה הסתיימה';
      task.status = 'completed';
      await task.save();
    }
  });
}

module.exports = { startCall, handleSession };
