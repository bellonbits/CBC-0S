import React, { useState, useEffect } from 'react';
import { 
  User, ChevronRight, Save, CheckCircle2, 
  Search, Filter, ArrowLeft, Info, Star, Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../lib/utils';
import { getDB } from '../lib/sqlite';
import { SyncManager } from '../lib/SyncManager';

const ScoreCard = ({ value, label, active, onClick, color }: any) => (
  <button 
    onClick={onClick}
    className={cn(
      "relative group flex flex-col items-center justify-center p-6 rounded-2xl border-2 transition-all",
      active ? "bg-primary/5 border-primary shadow-lg shadow-primary/10" : "bg-card border-border hover:border-primary/20"
    )}
  >
    <div className={cn(
      "text-2xl font-black mb-1",
      active ? "text-primary" : "text-muted-foreground"
    )}>
      {value}
    </div>
    <div className={cn(
      "text-[10px] font-bold uppercase tracking-widest",
      active ? "text-primary" : "text-muted-foreground"
    )}>
      {label}
    </div>
    {active && (
      <div className="absolute top-2 right-2 text-primary">
        <CheckCircle2 size={16} />
      </div>
    )}
  </button>
);

const Assessments: React.FC = () => {
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [score, setScore] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    const db = getDB();
    if (!db) {
      setLoading(false);
      return;
    }
    const result = await db.query('SELECT * FROM students ORDER BY full_name ASC');
    if (result.values) {
      setStudents(result.values);
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!selectedStudent || score === null) return;
    setSaving(true);
    
    const db = getDB();
    if (!db) return;

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    try {
      await db.run(
        'INSERT INTO assessment_scores (id, student_id, assessment_id, score, updated_at) VALUES (?, ?, ?, ?, ?)',
        [id, selectedStudent.id, 'default-assessment', score, now]
      );

      await SyncManager.queueAction('assessment_scores', 'INSERT', {
        id,
        student_id: selectedStudent.id,
        assessment_id: 'default-assessment',
        score,
        created_at: now
      });

      setStudents(prev => prev.map(s => s.id === selectedStudent.id ? { ...s, score } : s));

      setTimeout(() => {
        setSaving(false);
        setSelectedStudent(null);
        setScore(null);
      }, 1000);
    } catch (err) {
      console.error('Save Assessment Error:', err);
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-center font-bold text-muted-foreground">Loading Class Registry...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Active Assessment</h1>
          <p className="text-muted-foreground mt-1">Grade 4: Mathematics Competency Tracking</p>
        </div>
        {!selectedStudent && students.length > 0 && (
          <div className="flex items-center gap-2">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
              <input placeholder="Find student..." className="pl-10 pr-4 py-2 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20" />
            </div>
            <button className="p-2 bg-card border border-border rounded-lg text-muted-foreground hover:bg-muted transition-colors"><Filter size={18} /></button>
          </div>
        )}
      </div>

      <AnimatePresence mode="wait">
        {!selectedStudent ? (
          students.length > 0 ? (
            <motion.div 
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, x: -20 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              {students.map((student) => (
                <button 
                  key={student.id} 
                  onClick={() => setSelectedStudent(student)}
                  className="group flex items-center justify-between p-4 bg-card rounded-2xl border border-border hover:border-primary/30 hover:shadow-md transition-all text-left"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                      {student.full_name.split(' ').map((n: string) => n[0]).join('')}
                    </div>
                    <div>
                      <h4 className="font-bold text-foreground">{student.full_name}</h4>
                      <p className="text-xs text-muted-foreground font-medium">{student.class_id || 'G4 East'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {student.score > 0 ? (
                      <div className="flex items-center gap-1.5 bg-emerald-50 px-3 py-1.5 rounded-full text-emerald-600 font-bold text-[10px] uppercase tracking-widest">
                        <Star size={12} />
                        Score: {student.score}
                      </div>
                    ) : (
                      <div className="text-muted-foreground group-hover:text-primary transition-colors">
                        <ChevronRight size={20} />
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </motion.div>
          ) : (
            <motion.div 
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="py-20 text-center bg-card rounded-2xl border border-dashed border-border text-muted-foreground font-medium"
            >
              No students found in the active registry. Please register your class in the Student Directory first.
            </motion.div>
          )
        ) : (
          <motion.div 
            key="score"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            <button 
              onClick={() => setSelectedStudent(null)}
              className="flex items-center gap-2 text-sm font-bold text-primary hover:opacity-80 transition-opacity"
            >
              <ArrowLeft size={16} />
              Return to Student Registry
            </button>

            <div className="bg-card rounded-3xl border border-border shadow-xl shadow-primary/5 p-8">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-16 h-16 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center font-bold text-xl shadow-lg shadow-primary/20">
                  {selectedStudent.full_name.split(' ').map((n: string) => n[0]).join('')}
                </div>
                <div>
                  <h3 className="text-2xl font-bold">{selectedStudent.full_name}</h3>
                  <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">{selectedStudent.class_id || 'G4 East'} • Assessment Phase</p>
                </div>
              </div>

              <div className="bg-muted/30 rounded-2xl p-6 mb-8 flex gap-4">
                <div className="mt-1 text-primary"><Info size={20} /></div>
                <div>
                  <h5 className="font-bold text-sm mb-1">Standard Reference: Active Learning Strand</h5>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Assess the learner's ability to demonstrate practical competency in the current learning area as defined by the KICD framework.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                <ScoreCard value={1} label="Below" active={score === 1} onClick={() => setScore(1)} />
                <ScoreCard value={2} label="Approaching" active={score === 2} onClick={() => setScore(2)} />
                <ScoreCard value={3} label="Meeting" active={score === 3} onClick={() => setScore(3)} />
                <ScoreCard value={4} label="Exceeding" active={score === 4} onClick={() => setScore(4)} />
              </div>

              <button 
                onClick={handleSave}
                disabled={score === null || saving}
                className="w-full flex items-center justify-center gap-3 bg-primary text-primary-foreground p-5 rounded-2xl font-bold shadow-xl shadow-primary/20 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 transition-all"
              >
                {saving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                {saving ? "Processing Scores..." : "Submit Assessment"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Assessments;
