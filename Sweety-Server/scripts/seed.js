const bcrypt = require('bcrypt');

const env = require('../src/config/env');
const { pool, closeDatabase } = require('../src/config/database');

const DEMO_EMAIL = 'demo@sweety.local';
const DEMO_PASSWORD = 'SweetyDemo123!';

const seed = async () => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, env.bcryptRounds);
    const userResult = await client.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE
       SET name = EXCLUDED.name,
           password_hash = EXCLUDED.password_hash
       RETURNING id`,
      ['Sweety Demo', DEMO_EMAIL, passwordHash],
    );
    const userId = userResult.rows[0].id;

    await client.query(
      `INSERT INTO readings
         (user_id, reading_date, time_slot, glucose_value)
       VALUES
         ($1, CURRENT_DATE, 'Morning (fasting)', 96),
         ($1, CURRENT_DATE, 'After breakfast', 128),
         ($1, CURRENT_DATE - 1, 'Morning (fasting)', 92),
         ($1, CURRENT_DATE - 1, 'After dinner', 134),
         ($1, CURRENT_DATE - 7, 'After lunch', 121),
         ($1, (date_trunc('month', CURRENT_DATE) - INTERVAL '1 day')::date,
          'Morning (fasting)', 94),
         ($1, (date_trunc('month', CURRENT_DATE) - INTERVAL '10 days')::date,
          'After breakfast', 126),
         ($1, (date_trunc('month', CURRENT_DATE) - INTERVAL '20 days')::date,
          'After dinner', 139)
       ON CONFLICT (user_id, reading_date, time_slot) DO UPDATE
       SET glucose_value = EXCLUDED.glucose_value`,
      [userId],
    );

    await client.query('COMMIT');
    console.log(`Seeded demo account ${DEMO_EMAIL}`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

seed()
  .catch((error) => {
    console.error('Database seed failed', error);
    process.exitCode = 1;
  })
  .finally(closeDatabase);
