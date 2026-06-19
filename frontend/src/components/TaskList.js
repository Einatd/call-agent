import { useState } from 'react';

const STATUS_LABEL = {
  pending: { label: 'ממתין', emoji: '⏳' },
  calling: { label: 'בשיחה', emoji: '📞' },
  completed: { label: 'הושלם', emoji: '✅' },
  failed: { label: 'נכשל', emoji: '❌' }
};

export default function TaskList({ tasks }) {
  const [expanded, setExpanded] = useState(null);

  if (!tasks.length) {
    return <p className="empty">עדיין אין משימות. צור משימה ראשונה למעלה.</p>;
  }

  return (
    <div className="task-list">
      <h2>משימות</h2>
      {tasks.map(task => {
        const s = STATUS_LABEL[task.status] || STATUS_LABEL.pending;
        const isOpen = expanded === task._id;
        return (
          <div key={task._id} className={`task-card status-${task.status}`}>
            <div className="task-top" onClick={() => setExpanded(isOpen ? null : task._id)}>
              <span className="task-status">{s.emoji} {s.label}</span>
              <div className="task-info">
                <strong>{task.businessName || task.phoneNumber}</strong>
                <span className="task-desc">{task.description}</span>
              </div>
              <span className="task-time">
                {new Date(task.createdAt).toLocaleTimeString('he-IL')}
              </span>
              <span className="toggle">{isOpen ? '▲' : '▼'}</span>
            </div>

            {isOpen && (
              <div className="task-details">
                {task.result && (
                  <div className="task-result">
                    <strong>תוצאה:</strong> {task.result}
                  </div>
                )}
                {task.transcript?.length > 0 && (
                  <div className="transcript">
                    <strong>תמליל:</strong>
                    {task.transcript.map((t, i) => (
                      <div key={i} className={`line line-${t.role}`}>
                        <span className="role">{t.role === 'assistant' ? '🤖' : '👤'}</span>
                        <span>{t.content}</span>
                      </div>
                    ))}
                  </div>
                )}
                {!task.result && !task.transcript?.length && (
                  <p className="waiting">ממתין לנתונים מהשיחה...</p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
