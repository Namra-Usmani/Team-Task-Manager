const router = require('express').Router();
const pool = require('../db');
const auth = require('../middleware/auth');

// Get all projects for current user
router.get('/', auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, u.name as owner_name, pm.role as my_role
      FROM projects p
      JOIN project_members pm ON pm.project_id = p.id
      JOIN users u ON u.id = p.owner_id
      WHERE pm.user_id = $1
      ORDER BY p.created_at DESC
    `, [req.user.id]);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Create project
router.post('/', auth, async (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Project name required' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const proj = await client.query(
      'INSERT INTO projects (name, description, owner_id) VALUES ($1,$2,$3) RETURNING *',
      [name, description, req.user.id]
    );
    await client.query(
      'INSERT INTO project_members (project_id, user_id, role) VALUES ($1,$2,$3)',
      [proj.rows[0].id, req.user.id, 'admin']
    );
    await client.query('COMMIT');
    res.status(201).json(proj.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally { client.release(); }
});

// Get single project with members
router.get('/:id', auth, async (req, res) => {
  try {
    const proj = await pool.query(`
      SELECT p.*, u.name as owner_name, pm.role as my_role
      FROM projects p
      JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = $2
      JOIN users u ON u.id = p.owner_id
      WHERE p.id = $1
    `, [req.params.id, req.user.id]);
    if (!proj.rows.length) return res.status(404).json({ error: 'Project not found or access denied' });

    const members = await pool.query(`
      SELECT u.id, u.name, u.email, pm.role
      FROM project_members pm JOIN users u ON u.id = pm.user_id
      WHERE pm.project_id = $1
    `, [req.params.id]);

    res.json({ ...proj.rows[0], members: members.rows });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Add member to project (admin only)
router.post('/:id/members', auth, async (req, res) => {
  const { email, role = 'member' } = req.body;
  try {
    const myRole = await pool.query(
      'SELECT role FROM project_members WHERE project_id=$1 AND user_id=$2',
      [req.params.id, req.user.id]
    );
    if (!myRole.rows.length || myRole.rows[0].role !== 'admin')
      return res.status(403).json({ error: 'Only admins can add members' });

    const user = await pool.query('SELECT id FROM users WHERE email=$1', [email]);
    if (!user.rows.length) return res.status(404).json({ error: 'User not found' });

    await pool.query(
      'INSERT INTO project_members (project_id, user_id, role) VALUES ($1,$2,$3) ON CONFLICT (project_id, user_id) DO UPDATE SET role=$3',
      [req.params.id, user.rows[0].id, role]
    );
    res.json({ message: 'Member added' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Delete project (admin only)
router.delete('/:id', auth, async (req, res) => {
  try {
    const myRole = await pool.query(
      'SELECT role FROM project_members WHERE project_id=$1 AND user_id=$2',
      [req.params.id, req.user.id]
    );
    if (!myRole.rows.length || myRole.rows[0].role !== 'admin')
      return res.status(403).json({ error: 'Only admins can delete projects' });

    await pool.query('DELETE FROM projects WHERE id=$1', [req.params.id]);
    res.json({ message: 'Project deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
