require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api/tasks', require('./routes/tasks'));

app.get('/api/health', (_, res) => res.json({ status: 'ok' }));

// Initialize DB tables then start server
async function start() {
  const fs = require('fs');
  const schema = fs.readFileSync('./schema.sql', 'utf8');
  await pool.query(schema);
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

start().catch(console.error);