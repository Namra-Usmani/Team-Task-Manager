const router = require('express').Router();
const pool = require('../db');
const auth = require('../middleware/auth');

// Helper: check project membership
async function getMembership(projectId, userId) {
  const r = await pool.query(
    'SELECT role FROM project_members WHERE project_id=$1 AND user_id=$2',
    [projectId, userId]
  );
  return r.rows[0] || null;
}

// Get tasks for a project
router.get('/project/:projectId', auth, async (req, res) => {
  const membership = await getMembership(req.params.projectId, req.user.id);
  if (!membership) return res.status(403).json({ error: 'Access denied' });

  try {
    const result = await pool.query(`
      SELECT t.*, u.name as assignee_name, c.name as created_by_name
      FROM tasks t
      LEFT JOIN users u ON u.id = t.assignee_id
      LEFT JOIN users c ON c.id = t.created_by
      WHERE t.project_id = $1
      ORDER BY t.created_at DESC
    `, [req.params.projectId]);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Create task (admin only)
router.post('/project/:projectId', auth, async (req, res) => {
  const membership = await getMembership(req.params.projectId, req.user.id);
  if (!membership || membership.role !== 'admin')
    return res.status(403).json({ error: 'Only admins can create tasks' });

  const { title, description, priority, due_date, assignee_id } = req.body;
  if (!title) return res.status(400).json({ error: 'Title required' });

  try {
    const result = await pool.query(`
      INSERT INTO tasks (title, description, priority, due_date, assignee_id, project_id, created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *
    `, [title, description, priority || 'medium', due_date || null, assignee_id || null, req.params.projectId, req.user.id]);
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Update task status (any member) or full update (admin)
router.patch('/:id', auth, async (req, res) => {
  try {
    const task = await pool.query('SELECT * FROM tasks WHERE id=$1', [req.params.id]);
    if (!task.rows.length) return res.status(404).json({ error: 'Task not found' });

    const membership = await getMembership(task.rows[0].project_id, req.user.id);
    if (!membership) return res.status(403).json({ error: 'Access denied' });

    const { title, description, status, priority, due_date, assignee_id } = req.body;

    // Members can only update status
    if (membership.role === 'member' && (title || description || priority || due_date || assignee_id))
      return res.status(403).json({ error: 'Members can only update task status' });

    const result = await pool.query(`
      UPDATE tasks SET
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        status = COALESCE($3, status),
        priority = COALESCE($4, priority),
        due_date = COALESCE($5, due_date),
        assignee_id = COALESCE($6, assignee_id)
      WHERE id = $7 RETURNING *
    `, [title, description, status, priority, due_date, assignee_id, req.params.id]);
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Delete task (admin only)
router.delete('/:id', auth, async (req, res) => {
  try {
    const task = await pool.query('SELECT * FROM tasks WHERE id=$1', [req.params.id]);
    if (!task.rows.length) return res.status(404).json({ error: 'Task not found' });

    const membership = await getMembership(task.rows[0].project_id, req.user.id);
    if (!membership || membership.role !== 'admin')
      return res.status(403).json({ error: 'Only admins can delete tasks' });

    await pool.query('DELETE FROM tasks WHERE id=$1', [req.params.id]);
    res.json({ message: 'Task deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Dashboard: all tasks assigned to current user
router.get('/dashboard/me', auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT t.*, p.name as project_name, u.name as assignee_name
      FROM tasks t
      JOIN projects p ON p.id = t.project_id
      LEFT JOIN users u ON u.id = t.assignee_id
      JOIN project_members pm ON pm.project_id = t.project_id AND pm.user_id = $1
      WHERE t.assignee_id = $1 OR pm.role = 'admin'
      ORDER BY t.due_date ASC NULLS LAST
    `, [req.user.id]);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;