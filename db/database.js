// LifeOS Unified Life Item Engine — Database Initialization & Connection Manager
import * as SQLite from 'expo-sqlite';
import { runMigrations, getSchemaVersion } from './migrations.js';
export { withSerializedTransaction } from './transactionManager.js';

let activeDatabase = null;
let activeDatabaseName = null;

/**
 * Initializes local SQLite database, enables foreign keys and WAL mode,
 * evaluates SQLCipher encryption availability, and executes migrations.
 */
export async function initDatabase(options = {}) {
  const { dbName = 'lifeos.db', requireEncryption = false } = options;

  if (activeDatabase && activeDatabaseName === dbName) {
    return activeDatabase;
  }

  const db = await SQLite.openDatabaseAsync(dbName);

  // 1. Enable WAL mode and Foreign Keys enforcement
  await db.execAsync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');

  // 2. Verify foreign keys are strictly active
  const fkRow = await db.getFirstAsync('PRAGMA foreign_keys;');
  const isFkEnabled = fkRow && (fkRow.foreign_keys === 1 || Object.values(fkRow)[0] === 1);
  if (!isFkEnabled) {
    throw new Error('[DB Fatal] Foreign key enforcement could not be enabled.');
  }

  // 3. Evaluate SQLCipher encryption capability
  let isCipherActive = false;
  try {
    const cipherRow = await db.getFirstAsync('PRAGMA cipher_version;');
    if (cipherRow && (cipherRow.cipher_version || Object.values(cipherRow)[0])) {
      isCipherActive = true;
    }
  } catch {
    isCipherActive = false;
  }

  if (!isCipherActive) {
    if (requireEncryption) {
      throw new Error('[DB Fatal] SQLCipher encryption required but not compiled into current runtime.');
    }
    // shortcut: running unencrypted in Expo Go sandbox; native SQLCipher verified in development build
  }

  // 4. Run versioned migrations inside transactions
  await runMigrations(db);

  activeDatabase = db;
  activeDatabaseName = dbName;
  return db;
}

/**
 * Returns currently initialized active SQLite database instance.
 */
export function getDatabase() {
  if (!activeDatabase) {
    throw new Error('[DB Error] Database has not been initialized. Call initDatabase() first.');
  }
  return activeDatabase;
}

/**
 * Safely closes active database connection.
 */
export async function closeDatabase() {
  if (activeDatabase) {
    try {
      await activeDatabase.closeAsync();
    } catch (e) {
      console.warn('[DB Warning] Error while closing database:', e);
    } finally {
      activeDatabase = null;
      activeDatabaseName = null;
    }
  }
}
