import React, { useState, useEffect } from 'react';
import { 
  Users, UserPlus, Search, Filter, 
  ChevronRight, Star, TrendingUp, MoreVertical,
  Mail, Phone, Calendar, BookOpen, X, Loader2
} from 'lucide-react';
import { cn } from '../lib/utils';
import { getDB } from '../lib/sqlite';
import { SyncManager } from '../lib/SyncManager';

const Students: React.FC = () => {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newStudent, setNewStudent] = useState({
    full_name: '',
    admission_number: '',
    class_id: 'Grade 4 East',
    level: 'Meeting'
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    const db = getDB();
    if (!db) return;
    const result = await db.query('SELECT * FROM students ORDER BY full_name ASC');
    if (result.values) setStudents(result.values);
    setLoading(false);
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudent.full_name) return;
    setSaving(true);
    
    const db = getDB();
    if (!db) return;

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    try {
      await db.run(
        'INSERT INTO students (id, full_name, admission_number, class_id, level, score, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, newStudent.full_name, newStudent.admission_number, newStudent.class_id, newStudent.level, 3, now]
      );

      await SyncManager.queueAction('students', 'INSERT', {
        id,
        ...newStudent,
        score: 3,
        created_at: now
      });

      await fetchStudents();
      setShowAddForm(false);
      setNewStudent({ full_name: '', admission_number: '', class_id: 'Grade 4 East', level: 'Meeting' });
    } catch (err) {
      console.error('Error adding student:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Student Directory</h1>
          <p className="text-muted-foreground mt-1">Manage all registered students across classrooms.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-bold shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity"
          >
            <UserPlus size={18} />
            Register Student
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={18} />
          <input 
            placeholder="Search by name, admission number, or grade..." 
            className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>
        <button className="flex items-center gap-2 px-4 py-3 bg-card border border-border rounded-xl text-sm font-bold text-muted-foreground hover:bg-muted transition-colors">
          <Filter size={18} />
          Filters
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-muted-foreground font-bold">Synchronizing Registry...</div>
      ) : students.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {students.map((student) => (
            <div key={student.id} className="bg-card rounded-2xl border border-border p-6 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all group relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <button className="p-1.5 hover:bg-muted rounded-md"><MoreVertical size={18} /></button>
              </div>
              
              <div className="flex items-start gap-4 mb-6">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xl">
                  {student.full_name.split(' ').map((n: string) => n[0]).join('')}
                </div>
                <div>
                  <h4 className="font-bold text-lg text-foreground mb-0.5">{student.full_name}</h4>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{student.admission_number || 'NO-ADM'}</span>
                    <div className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                    <span className="text-xs font-bold text-primary">{student.class_id || 'G4 East'}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">CBC Level</p>
                  <span className={cn(
                    "inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest",
                    student.level === 'Exceeding' ? "bg-emerald-100 text-emerald-700" :
                    student.level === 'Meeting' ? "bg-blue-100 text-blue-700" :
                    student.level === 'Approaching' ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"
                  )}>
                    {student.level || 'Pending'}
                  </span>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Attendance</p>
                  <div className="flex items-center gap-1.5 font-bold text-sm text-foreground">
                    <TrendingUp size={14} className="text-emerald-500" />
                    {student.attendance || '100%'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-4 border-t border-border">
                <button className="flex-1 py-2 rounded-lg bg-muted/50 text-[11px] font-bold text-muted-foreground hover:bg-primary hover:text-white transition-all uppercase tracking-widest">
                  View Profile
                </button>
                <button className="px-3 py-2 rounded-lg bg-muted/50 text-muted-foreground hover:bg-primary/10 hover:text-primary transition-all">
                  <Mail size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-20 text-center bg-card rounded-2xl border border-dashed border-border text-muted-foreground font-medium">
          No students found in the registry. Use the "Register Student" button to begin.
        </div>
      )}

      {/* Add Student Modal Mockup */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-card w-full max-w-md rounded-3xl border border-border p-8 shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl font-bold">New Registry Entry</h3>
              <button onClick={() => setShowAddForm(false)} className="p-2 hover:bg-muted rounded-full"><X size={20} /></button>
            </div>
            <form onSubmit={handleAddStudent} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">Full Identity</label>
                <input 
                  autoFocus
                  placeholder="e.g. Alvin Otieno"
                  className="w-full px-4 py-3 bg-muted/50 border-none rounded-xl text-sm font-medium focus:ring-2 focus:ring-primary/20 outline-none"
                  value={newStudent.full_name}
                  onChange={e => setNewStudent({...newStudent, full_name: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">Admission Number</label>
                <input 
                  placeholder="e.g. 2024/0042"
                  className="w-full px-4 py-3 bg-muted/50 border-none rounded-xl text-sm font-medium focus:ring-2 focus:ring-primary/20 outline-none"
                  value={newStudent.admission_number}
                  onChange={e => setNewStudent({...newStudent, admission_number: e.target.value})}
                />
              </div>
              <button 
                type="submit"
                disabled={saving || !newStudent.full_name}
                className="w-full bg-primary text-white py-4 rounded-2xl font-bold shadow-xl shadow-primary/20 flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {saving ? <Loader2 className="animate-spin" size={20} /> : <UserPlus size={20} />}
                {saving ? "Registering..." : "Complete Registration"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Students;
