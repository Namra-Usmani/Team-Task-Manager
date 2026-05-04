import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, UserPlus } from 'lucide-react';
import { format, parseISO, isPast } from 'date-fns';

const STATUSES = ['todo', 'in_progress', 'done'];

export default function ProjectDetail() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [taskForm, setTaskForm] = useState({ title: '', description: '', priority: 'medium', due_date: '', assignee_id: '' });
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('member');
  const [editTask, setEditTask] = useState(null);

  const loadProject = () => api.get(`/projects/${id}`).then(r => setProject(r.data));
  const loadTasks = () => api.get(`/tasks/project/${id}`).then(r => setTasks(r.data));

  useEffect(() => { loadProject(); loadTasks(); }, [id]);

  const isAdmin = project?.my_role === 'admin';

  const createTask = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/tasks/project/${id}`, { ...taskForm, assignee_id: taskForm.assignee_id || null });
      toast.success('Task created!');
      setTaskForm({ title: '', description: '', priority: 'medium', due_date: '', assignee_id: '' });
      setShowTaskForm(false);
      loadTasks();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const updateStatus = async (taskId, status) => {
    try { await api.patch(`/tasks/${taskId}`, { status }); loadTasks(); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const deleteTask = async (taskId) => {
    if (!confirm('Delete task?')) return;
    try { await api.delete(`/tasks/${taskId}`); toast.success('Deleted'); loadTasks(); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const addMember = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/projects/${id}/members`, { email: memberEmail, role: memberRole });
      toast.success('Member added!');
      setMemberEmail(''); setShowMemberForm(false);
      loadProject();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  if (!project) return <div style={{ color: 'var(--muted)' }}>Loading...</div>;

  const grouped = STATUSES.reduce((acc, s) => { acc[s] = tasks.filter(t => t.status === s); return acc; }, {});
  const colLabels = { todo: 'To Do', in_progress: 'In Progress', done: 'Done' };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.8rem' }}>{project.name}</h1>
          <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>{project.description}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {isAdmin && <>
            <button className="btn btn-ghost" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }} onClick={() => setShowMemberForm(!showMemberForm)}>
              <UserPlus size={15} /> Add Member
            </button>
            <button className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }} onClick={() => setShowTaskForm(!showTaskForm)}>
              <Plus size={15} /> Add Task
            </button>
          </>}
        </div>
      </div>

      {/* Members */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {project.members?.map(m => (
          <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'var(--surface2)', padding: '0.3rem 0.8rem', borderRadius: 20, fontSize: '0.82rem' }}>
            <span>{m.name}</span>
            <span className={`badge badge-${m.role}`}>{m.role}</span>
          </div>
        ))}
      </div>

      {showMemberForm && (
        <form onSubmit={addMember} className="card" style={{ marginBottom: '1.5rem', display: 'flex', gap: '0.8rem', alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}><label>Member Email</label><input type="email" value={memberEmail} onChange={e => setMemberEmail(e.target.value)} required /></div>
          <div style={{ width: 140 }}><label>Role</label>
            <select value={memberRole} onChange={e => setMemberRole(e.target.value)}>
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <button className="btn btn-primary" type="submit">Add</button>
        </form>
      )}

      {showTaskForm && isAdmin && (
        <form onSubmit={createTask} className="card" style={{ marginBottom: '1.5rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div style={{ gridColumn: '1/-1' }}><h3>New Task</h3></div>
          <div style={{ gridColumn: '1/-1' }}><label>Title *</label><input value={taskForm.title} onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))} required /></div>
          <div style={{ gridColumn: '1/-1' }}><label>Description</label><textarea rows={2} value={taskForm.description} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))} /></div>
          <div><label>Priority</label>
            <select value={taskForm.priority} onChange={e => setTaskForm(f => ({ ...f, priority: e.target.value }))}>
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
            </select>
          </div>
          <div><label>Due Date</label><input type="date" value={taskForm.due_date} onChange={e => setTaskForm(f => ({ ...f, due_date: e.target.value }))} /></div>
          <div><label>Assign To</label>
            <select value={taskForm.assignee_id} onChange={e => setTaskForm(f => ({ ...f, assignee_id: e.target.value }))}>
              <option value="">Unassigned</option>
              {project.members?.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem' }}>
            <button className="btn btn-primary" type="submit">Create Task</button>
            <button className="btn btn-ghost" type="button" onClick={() => setShowTaskForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      {/* Kanban Board */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
        {STATUSES.map(status => (
          <div key={status}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.8rem' }}>
              <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: '0.9rem' }}>{colLabels[status]}</span>
              <span style={{ background: 'var(--surface2)', borderRadius: 20, padding: '0.1rem 0.6rem', fontSize: '0.8rem', color: 'var(--muted)' }}>{grouped[status].length}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {grouped[status].map(t => (
                <div key={t.id} className="card" style={{ padding: '0.9rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                    <span style={{ fontWeight: 500, fontSize: '0.9rem', flex: 1 }}>{t.title}</span>
                    {isAdmin && <button className="btn btn-ghost" style={{ padding: '0.2rem 0.4rem' }} onClick={() => deleteTask(t.id)}><Trash2 size={12} /></button>}
                  </div>
                  {t.description && <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.3rem' }}>{t.description}</p>}
                  <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.6rem', flexWrap: 'wrap' }}>
                    <span className={`badge badge-${t.priority}`}>{t.priority}</span>
                    {t.assignee_name && <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>👤 {t.assignee_name}</span>}
                    {t.due_date && <span style={{ fontSize: '0.75rem', color: isPast(parseISO(t.due_date)) && t.status !== 'done' ? 'var(--high)' : 'var(--muted)' }}>📅 {format(parseISO(t.due_date), 'MMM d')}</span>}
                  </div>
                  <select value={t.status} onChange={e => updateStatus(t.id, e.target.value)}
                    style={{ marginTop: '0.7rem', fontSize: '0.8rem', padding: '0.3rem 0.5rem' }}>
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>
              ))}
              {grouped[status].length === 0 && (
                <div style={{ border: '1px dashed var(--border)', borderRadius: 8, padding: '1.5rem', textAlign: 'center', color: 'var(--muted)', fontSize: '0.85rem' }}>
                  No tasks
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}