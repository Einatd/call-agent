import { useState, useEffect } from 'react';
import TaskForm from './components/TaskForm';
import TaskList from './components/TaskList';
import './App.css';

const API = 'http://localhost:5001';

export default function App() {
  const [tasks, setTasks] = useState([]);

  const fetchTasks = async () => {
    const res = await fetch(`${API}/tasks`);
    const data = await res.json();
    setTasks(data);
  };

  useEffect(() => {
    fetchTasks();
    const interval = setInterval(fetchTasks, 5000);
    return () => clearInterval(interval);
  }, []);

  const onSubmit = async (form) => {
    const res = await fetch(`${API}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    if (res.ok) fetchTasks();
  };

  return (
    <div className="app" dir="rtl">
      <header className="app-header">
        <h1>📞 סוכן שיחות</h1>
        <p>תן לבוט לנהל את השיחות הבאות בשבילך</p>
      </header>
      <main className="app-main">
        <TaskForm onSubmit={onSubmit} />
        <TaskList tasks={tasks} />
      </main>
    </div>
  );
}
