// LifeOS Unified Life Item Engine — Database Connection & Transaction Manager
// Guarantees deliberate serialization of transactions, reads, and writes on the shared SQLite connection.
// Prevents concurrent query bleeding into active transactions (Expo SDK 58 documented behavior).

let connectionQueue = Promise.resolve();

/**
 * Deliberately serializes any operation on the shared database connection.
 * Ensures no unrelated read or write query can accidentally execute while
 * a transaction callback is in flight.
 */
export async function withConnection(callback) {
  const next = connectionQueue.then(callback, callback);
  connectionQueue = next.catch(() => {});
  return await next;
}

/**
 * Executes a callback inside an isolated, serialized database transaction.
 */
export async function withSerializedTransaction(db, callback) {
  return await withConnection(async () => {
    return await db.withTransactionAsync(callback);
  });
}
