import { getDB } from './sqlite';
import { supabase } from './supabase';

export const SyncManager = {
  async queueAction(tableName: string, action: 'INSERT' | 'UPDATE' | 'DELETE', data: any) {
    const db = getDB();
    if (!db) return;

    // 1. Write to local storage first (Optimistic UI state)
    // In a real app, you'd update the specific table here too
    
    // 2. Add to sync queue
    await db.run(
      'INSERT INTO sync_queue (table_name, action, data) VALUES (?, ?, ?)',
      [tableName, action, JSON.stringify(data)]
    );

    // 3. Try to sync immediately if online
    this.processQueue();
  },

  async processQueue() {
    if (!navigator.onLine) return;

    const db = getDB();
    if (!db) return;

    const queue = await db.query('SELECT * FROM sync_queue ORDER BY created_at ASC');
    if (!queue.values || queue.values.length === 0) return;

    for (const item of queue.values) {
      try {
        const { table_name, action, data } = item;
        const parsedData = JSON.parse(data);

        let error;
        if (action === 'INSERT') {
          const { error: err } = await supabase.from(table_name).insert(parsedData);
          error = err;
        } else if (action === 'UPDATE') {
          const { error: err } = await supabase.from(table_name).update(parsedData).eq('id', parsedData.id);
          error = err;
        }

        if (!error) {
          // Success, remove from queue
          await db.run('DELETE FROM sync_queue WHERE id = ?', [item.id]);
        } else {
          console.error(`Sync error for ${table_name}:`, error);
          // Stop processing if there's an error to maintain order
          break;
        }
      } catch (err) {
        console.error('Process Queue Exception:', err);
        break;
      }
    }
  }
};
