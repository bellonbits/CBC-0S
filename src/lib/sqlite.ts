import { Capacitor } from '@capacitor/core';

// ─── Web localStorage fallback ───────────────────────────────────────────────

type Row = { [key: string]: any };

class WebDB {
  private tables: { [name: string]: Row[] } = {};
  private autoInc: { [name: string]: number } = {};

  constructor() {
    this.load();
    this.ensureSeeds();
  }

  private load() {
    try {
      const raw = localStorage.getItem('cbcos_db');
      if (raw) {
        const parsed = JSON.parse(raw);
        this.tables = parsed.tables ?? {};
        this.autoInc = parsed.autoInc ?? {};
      }
    } catch {
      this.tables = {};
      this.autoInc = {};
    }
  }

  private persist() {
    localStorage.setItem('cbcos_db', JSON.stringify({ tables: this.tables, autoInc: this.autoInc }));
  }

  private ensureSeeds() {
    if (!this.tables['subjects'] || this.tables['subjects'].length === 0) {
      this.tables['subjects'] = [
        { id: 'math', name: 'Mathematics' },
        { id: 'eng', name: 'English Activities' },
        { id: 'sci', name: 'Science & Technology' },
        { id: 'soc', name: 'Social Studies' },
        { id: 'cre', name: 'CRE' },
        { id: 'art', name: 'Creative Arts' },
      ];
    }
    if (!this.tables['competencies'] || this.tables['competencies'].length === 0) {
      this.tables['competencies'] = [
        { id: 'c1', subject_id: 'math', grade_level: '4', code: 'MTH.4.1', description: 'Count, read and write whole numbers up to 1,000,000.' },
        { id: 'c2', subject_id: 'math', grade_level: '4', code: 'MTH.4.2', description: 'Solve problems involving addition, subtraction, multiplication and division.' },
        { id: 'c3', subject_id: 'math', grade_level: '4', code: 'MTH.4.3', description: 'Identify and work with fractions using real-world contexts.' },
        { id: 'c4', subject_id: 'math', grade_level: '5', code: 'MTH.5.1', description: 'Work with fractions, decimals and percentages in context.' },
        { id: 'c5', subject_id: 'math', grade_level: '5', code: 'MTH.5.2', description: 'Apply geometry concepts: perimeter, area, and basic shapes.' },
        { id: 'c6', subject_id: 'math', grade_level: '6', code: 'MTH.6.1', description: 'Solve problems involving ratios, rates and proportional reasoning.' },
        { id: 'c7', subject_id: 'eng', grade_level: '4', code: 'ENG.4.1', description: 'Listen and respond to oral texts with understanding and critical thinking.' },
        { id: 'c8', subject_id: 'eng', grade_level: '4', code: 'ENG.4.2', description: 'Read and comprehend grade-level texts with fluency and expression.' },
        { id: 'c9', subject_id: 'eng', grade_level: '4', code: 'ENG.4.3', description: 'Write legibly and express ideas in well-structured sentences.' },
        { id: 'c10', subject_id: 'eng', grade_level: '5', code: 'ENG.5.1', description: 'Demonstrate understanding of complex texts through summarizing and inference.' },
        { id: 'c11', subject_id: 'sci', grade_level: '4', code: 'SCI.4.1', description: 'Identify and describe properties of common materials and their uses.' },
        { id: 'c12', subject_id: 'sci', grade_level: '4', code: 'SCI.4.2', description: 'Observe and explain basic plant and animal life processes.' },
        { id: 'c13', subject_id: 'sci', grade_level: '5', code: 'SCI.5.1', description: 'Investigate forces and motion in the environment.' },
        { id: 'c14', subject_id: 'soc', grade_level: '4', code: 'SST.4.1', description: 'Identify physical features and human activities in the local environment.' },
        { id: 'c15', subject_id: 'soc', grade_level: '4', code: 'SST.4.2', description: 'Understand civic responsibilities and rights as a Kenyan citizen.' },
        { id: 'c16', subject_id: 'cre', grade_level: '4', code: 'CRE.4.1', description: 'Explain the importance of Christian values in daily life.' },
        { id: 'c17', subject_id: 'art', grade_level: '4', code: 'ART.4.1', description: 'Use a variety of materials and techniques to create original artwork.' },
      ];
    }
    this.persist();
  }

  async execute(sql: string): Promise<any> {
    const stmts = sql.split(';').map(s => s.trim()).filter(Boolean);
    for (const stmt of stmts) {
      const m = stmt.match(/CREATE TABLE IF NOT EXISTS\s+(\w+)/i);
      if (m && !this.tables[m[1]]) {
        this.tables[m[1]] = [];
      }
    }
    this.persist();
    return { changes: { changes: 0 } };
  }

  async open(): Promise<void> {}

  async query(sql: string, params: any[] = []): Promise<{ values: any[] }> {
    const s = sql.trim().replace(/\s+/g, ' ');
    const m = s.match(/^SELECT \* FROM (\w+)(.*)?$/i);
    if (!m) return { values: [] };

    const tableName = m[1];
    const rest = (m[2] || '').trim();
    let rows = [...(this.tables[tableName] || [])];

    // WHERE
    const wm = rest.match(/^WHERE (.+?)(?:\s+ORDER BY|$)/i);
    if (wm) {
      rows = this.filterWhere(rows, wm[1].trim(), params, 0).rows;
    }

    // ORDER BY
    const om = rest.match(/ORDER BY (\w+)\s+(ASC|DESC)/i);
    if (om) {
      const col = om[1];
      const dir = om[2].toUpperCase();
      rows.sort((a, b) => {
        const av = String(a[col] ?? '');
        const bv = String(b[col] ?? '');
        return dir === 'ASC' ? av.localeCompare(bv) : bv.localeCompare(av);
      });
    }

    return { values: rows };
  }

  private filterWhere(rows: Row[], where: string, params: any[], offset: number): { rows: Row[]; next: number } {
    let idx = offset;
    const conditions = where.split(/\s+AND\s+/i).map(c => c.trim());
    const ops: { col: string; op: string; val: any }[] = [];

    for (const cond of conditions) {
      const m = cond.match(/^(\w+)\s*(=|!=)\s*\?/);
      if (m) ops.push({ col: m[1], op: m[2], val: params[idx++] });
    }

    return {
      rows: rows.filter(row =>
        ops.every(({ col, op, val }) => (op === '=' ? row[col] === val : row[col] !== val))
      ),
      next: idx,
    };
  }

  async run(sql: string, params: any[] = []): Promise<any> {
    const s = sql.trim().replace(/\s+/g, ' ');

    // INSERT [OR REPLACE] INTO table (cols) VALUES (?,...)
    const im = s.match(/^INSERT\s+(?:OR REPLACE\s+)?INTO (\w+)\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)/i);
    if (im) {
      const table = im[1];
      const cols = im[2].split(',').map(c => c.trim());
      if (!this.tables[table]) this.tables[table] = [];

      const row: Row = {};
      cols.forEach((col, i) => { row[col] = params[i] ?? null; });

      // Auto-assign integer id when not in column list
      if (!cols.includes('id')) {
        this.autoInc[table] = (this.autoInc[table] ?? 0) + 1;
        row['id'] = this.autoInc[table];
      }
      // Default created_at when not provided
      if (!cols.includes('created_at')) {
        row['created_at'] = new Date().toISOString();
      }

      // OR REPLACE: remove existing row with same id first
      if (/OR REPLACE/i.test(s) && row['id'] != null) {
        this.tables[table] = this.tables[table].filter(r => r.id !== row['id']);
      }

      this.tables[table].push(row);
      this.persist();
      return { changes: { changes: 1, lastId: row['id'] } };
    }

    // UPDATE table SET col=?,... WHERE col=?
    const um = s.match(/^UPDATE (\w+)\s+SET (.+?)\s+WHERE (.+)$/i);
    if (um) {
      const table = um[1];
      if (!this.tables[table]) return { changes: { changes: 0 } };

      const setCols = um[2].split(',').map(c => {
        const m = c.trim().match(/^(\w+)\s*=\s*\?/);
        return m ? m[1] : null;
      }).filter(Boolean) as string[];

      const setVals = setCols.map((_, i) => params[i]);
      const whereOffset = setCols.length;
      const ops: { col: string; op: string; val: any }[] = [];
      let idx = whereOffset;

      for (const cond of um[3].split(/\s+AND\s+/i)) {
        const m = cond.trim().match(/^(\w+)\s*(=|!=)\s*\?/);
        if (m) ops.push({ col: m[1], op: m[2], val: params[idx++] });
      }

      let changed = 0;
      this.tables[table] = this.tables[table].map(row => {
        const matches = ops.every(({ col, op, val }) => (op === '=' ? row[col] === val : row[col] !== val));
        if (matches) {
          changed++;
          const updated = { ...row };
          setCols.forEach((col, i) => { updated[col] = setVals[i]; });
          return updated;
        }
        return row;
      });

      this.persist();
      return { changes: { changes: changed } };
    }

    // DELETE FROM table WHERE col=?
    const dm = s.match(/^DELETE FROM (\w+)\s+WHERE (.+)$/i);
    if (dm) {
      const table = dm[1];
      if (!this.tables[table]) return { changes: { changes: 0 } };

      let idx = 0;
      const ops: { col: string; op: string; val: any }[] = [];
      for (const cond of dm[2].split(/\s+AND\s+/i)) {
        const m = cond.trim().match(/^(\w+)\s*(=|!=)\s*\?/);
        if (m) ops.push({ col: m[1], op: m[2], val: params[idx++] });
      }

      const before = this.tables[table].length;
      this.tables[table] = this.tables[table].filter(row =>
        !ops.every(({ col, op, val }) => (op === '=' ? row[col] === val : row[col] !== val))
      );

      this.persist();
      return { changes: { changes: before - this.tables[table].length } };
    }

    return { changes: { changes: 0 } };
  }
}

// ─── Capacitor SQLite (native) ───────────────────────────────────────────────

let db: any = null;

export const initDB = async (): Promise<any> => {
  if (db) return db;

  const isNative = Capacitor.isNativePlatform();

  if (!isNative) {
    // Web: use localStorage-backed DB
    const webDb = new WebDB();
    // Create tables to match schema (seeds subjects/competencies already done in constructor)
    await webDb.execute(`
      CREATE TABLE IF NOT EXISTS schools (id TEXT PRIMARY KEY, name TEXT, code TEXT, county TEXT, updated_at TEXT);
      CREATE TABLE IF NOT EXISTS profiles (id TEXT PRIMARY KEY, school_id TEXT, full_name TEXT, role TEXT, phone_number TEXT, updated_at TEXT);
      CREATE TABLE IF NOT EXISTS invitations (id TEXT PRIMARY KEY, school_id TEXT, email TEXT, role TEXT, status TEXT, created_at TEXT);
      CREATE TABLE IF NOT EXISTS students (id TEXT PRIMARY KEY, full_name TEXT, admission_number TEXT, class_id TEXT, grade_level TEXT, level TEXT, score INTEGER, status TEXT, attendance TEXT, updated_at TEXT);
      CREATE TABLE IF NOT EXISTS lessons (id TEXT PRIMARY KEY, topic TEXT, subject_id TEXT, learning_outcomes TEXT, activities TEXT, rubric TEXT, synced INTEGER, updated_at TEXT);
      CREATE TABLE IF NOT EXISTS assessment_scores (id TEXT PRIMARY KEY, student_id TEXT, assessment_id TEXT, score INTEGER, feedback TEXT, synced INTEGER, updated_at TEXT);
      CREATE TABLE IF NOT EXISTS sync_queue (id INTEGER PRIMARY KEY, table_name TEXT, action TEXT, data TEXT, created_at TEXT)
    `);
    db = webDb;
    return db;
  }

  // Native: use Capacitor SQLite
  try {
    const { CapacitorSQLite, SQLiteConnection } = await import('@capacitor-community/sqlite');
    const sqlite = new SQLiteConnection(CapacitorSQLite);

    const ret = await sqlite.checkConnectionsConsistency();
    const isConn = (await sqlite.isConnection('cbcos_db', false)).result;

    if (ret.result && isConn) {
      db = await sqlite.retrieveConnection('cbcos_db', false);
    } else {
      db = await sqlite.createConnection('cbcos_db', false, 'no-encryption', 1, false);
    }

    await db.open();

    await db.execute(`
      CREATE TABLE IF NOT EXISTS schools (id TEXT PRIMARY KEY, name TEXT NOT NULL, code TEXT, county TEXT, updated_at TEXT);
      CREATE TABLE IF NOT EXISTS profiles (id TEXT PRIMARY KEY, school_id TEXT, full_name TEXT NOT NULL, role TEXT NOT NULL, phone_number TEXT, updated_at TEXT);
      CREATE TABLE IF NOT EXISTS invitations (id TEXT PRIMARY KEY, school_id TEXT NOT NULL, email TEXT NOT NULL, role TEXT NOT NULL, status TEXT DEFAULT 'pending', created_at TEXT);
      CREATE TABLE IF NOT EXISTS subjects (id TEXT PRIMARY KEY, name TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS competencies (id TEXT PRIMARY KEY, subject_id TEXT, grade_level TEXT, code TEXT, description TEXT);
      CREATE TABLE IF NOT EXISTS students (id TEXT PRIMARY KEY, full_name TEXT NOT NULL, admission_number TEXT, class_id TEXT, grade_level TEXT, level TEXT, score INTEGER DEFAULT 0, status TEXT, attendance TEXT, updated_at TEXT);
      CREATE TABLE IF NOT EXISTS lessons (id TEXT PRIMARY KEY, topic TEXT NOT NULL, subject_id TEXT, learning_outcomes TEXT, activities TEXT, rubric TEXT, synced INTEGER DEFAULT 0, updated_at TEXT);
      CREATE TABLE IF NOT EXISTS assessment_scores (id TEXT PRIMARY KEY, student_id TEXT NOT NULL, assessment_id TEXT NOT NULL, score INTEGER, feedback TEXT, synced INTEGER DEFAULT 0, updated_at TEXT);
      CREATE TABLE IF NOT EXISTS sync_queue (id INTEGER PRIMARY KEY AUTOINCREMENT, table_name TEXT NOT NULL, action TEXT NOT NULL, data TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP)
    `);

    return db;
  } catch (err) {
    console.error('Native SQLite init failed, falling back to web DB:', err);
    const webDb = new WebDB();
    db = webDb;
    return db;
  }
};

export const getDB = () => db;
