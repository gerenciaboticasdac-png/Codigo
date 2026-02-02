import pg from 'pg';

const { Pool } = pg;

const HOST = process.env.PGHOST || 'localhost';
const PORT = process.env.PGPORT ? parseInt(process.env.PGPORT) : 5432;
const USER = process.env.PGUSER || 'postgres';
const PASSWORD = process.env.PGPASSWORD || '';
const DATABASE = process.env.PGDATABASE || 'codigo';

async function main() {
  const poolConfig = { 
    host: HOST, 
    port: PORT, 
    user: USER, 
    database: DATABASE,
    ssl: false
  };
  
  if (PASSWORD) poolConfig.password = PASSWORD;
  
  const pool = new Pool(poolConfig);
  try {
    console.log('[migrate] Conectando a PostgreSQL...');
    await pool.query('SELECT NOW()');

    console.log('[migrate] Agregando columna message a active_alerts si no existe...');
    await pool.query(`ALTER TABLE active_alerts ADD COLUMN IF NOT EXISTS message TEXT;`);
    console.log('[migrate] ✓ Columna message agregada o ya existía');

    console.log('[migrate] Verificando estructura de active_alerts...');
    const result = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'active_alerts' 
      ORDER BY ordinal_position;
    `);
    
    console.log('[migrate] Estructura actual de active_alerts:');
    result.rows.forEach(row => {
      console.log(`  - ${row.column_name}: ${row.data_type}`);
    });

    console.log('[migrate] ✓ Migración completada exitosamente');
  } catch (err) {
    console.error('[migrate] Error:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
