import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { initializeDatabase, seedDatabase } from './db/init.js';
import authRoutes from './routes/auth.js';
import requestRoutes from './routes/requests.js';
import plazaRoutes from './routes/plazas.js';
import applicationRoutes from './routes/applications.js';
import sessionRoutes from './routes/sessions.js';
import assignmentRoutes from './routes/monitorAssignments.js';
import notificationRoutes from './routes/notifications.js';
import auditRoutes from './routes/audit.js';
import userRoutes from './routes/users.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/plazas', plazaRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/users', userRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

async function start() {
  try {
    console.log('Initializing database...');
    await initializeDatabase();
    await seedDatabase();
    console.log('Database ready!');

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
