import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/monitorias',
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

export default pool;
