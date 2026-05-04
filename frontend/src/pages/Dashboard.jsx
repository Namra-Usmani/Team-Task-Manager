import { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { CheckCircle2, Clock, AlertCircle, ListTodo } from 'lucide-react';
import { format, isPast, parseISO } from 'date-fns';

export default function Dashboard() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);

  useEffect(() => { api.get('/tasks/dashboard/me').then(r => setTasks(r.data)); }, []);

  const todo = tasks.filter(t => t.status === 'todo').length;
  const inprog = tasks.filter(t => t.status === 'in_progress').length;
  const done = tasks.filter(t => t.status === 'done').length;
  const overdue = tasks.filter(t => t.due_date && isPast(parseISO(t.due_date)) && t.status !== 'done').length;

  const stats = [
    { label: 'To Do', value: todo, icon: <ListTodo size={20} />, color: 'var(--todo)' },
    { label: 'In Progress', value: inprog, icon: <Clock size={20} />, color: 'var(--inprog)' },
    { label: 'Done', value: done, icon: <CheckCircle2 size={20} />, color: 'var(--done)' },
    { label: 'Overdue', value: overdue, icon: <AlertCircle size={20} />, color: 'var(--high)' },
  ];

  return (
    <div>
      <h1 style={{ fontSize: '1.8rem', marginBottom: '0.3rem' }}>Dashboard</h1>
      <p style={{ color: 'var(--muted)', marginBottom: '2rem' }}>Hello, {user?.name} 👋</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
        {stats.map(s => (
          <div key={s.label} className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ color: s.color, background: `${s.color}18`, padding: '0.6rem', borderRadius: 8 }}>{s.icon}</div>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'Syne' }}>{s.value}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      <h3 style={{ marginBottom: '1rem' }}>All Tasks</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        {tasks.length === 0 && <p style={{ color: 'var(--muted)' }}>No tasks yet. Create a project and add tasks!</p>}
        {tasks.map(t => (
          <div key={t.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.9rem 1.2rem' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 500 }}>{t.title}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{t.project_name}</div>
            </div>
            <span className={`badge badge-${t.status === 'in_progress' ? 'inprog' : t.status}`}>
              {t.status.replace('_', ' ')}
            </span>
            <span className={`badge badge-${t.priority}`}>{t.priority}</span>
            {t.due_date && (
              <span style={{ fontSize: '0.8rem', color: isPast(parseISO(t.due_date)) && t.status !== 'done' ? 'var(--high)' : 'var(--muted)' }}>
                {format(parseISO(t.due_date), 'MMM d')}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}