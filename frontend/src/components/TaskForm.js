import { useState } from 'react';

export default function TaskForm({ onSubmit }) {
  const [form, setForm] = useState({
    description: '',
    phoneNumber: '',
    businessName: ''
  });
  const [loading, setLoading] = useState(false);

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await onSubmit(form);
    setForm({ description: '', phoneNumber: '', businessName: '' });
    setLoading(false);
  };

  return (
    <form className="task-form" onSubmit={submit}>
      <h2>משימה חדשה</h2>

      <label>
        תיאור המשימה
        <textarea
          name="description"
          value={form.description}
          onChange={handle}
          placeholder="למשל: קבע לי תור לספר ביום שלישי בשעות הבוקר"
          rows={3}
          required
        />
      </label>

      <label>
        מספר טלפון של העסק
        <input
          name="phoneNumber"
          value={form.phoneNumber}
          onChange={handle}
          placeholder="+972501234567"
          required
        />
      </label>

      <label>
        שם העסק (אופציונלי)
        <input
          name="businessName"
          value={form.businessName}
          onChange={handle}
          placeholder="מספרת כהן"
        />
      </label>

      <button type="submit" disabled={loading}>
        {loading ? 'מתחיל שיחה...' : '📞 התחל שיחה'}
      </button>
    </form>
  );
}
