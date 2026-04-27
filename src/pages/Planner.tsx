import React, { useState, useEffect } from 'react';
import { 
  Sparkles, Save, Loader2, ChevronRight, CheckCircle2, 
  BrainCircuit, BookOpen, Target, ListChecks, ArrowLeft,
  Wand2, Layout
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { SyncManager } from '../lib/SyncManager';
import { getDB } from '../lib/sqlite';
import { cn } from '../lib/utils';

interface LessonPlan {
  topic: string;
  grade: string;
  subject: string;
  outcomes: string[];
  activities: { step: number; description: string }[];
  rubric: { level: string; criteria: string }[];
}

const Planner: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [topic, setTopic] = useState('');
  const [grade, setGrade] = useState('4');
  const [subject, setSubject] = useState('Mathematics');
  const [plan, setPlan] = useState<LessonPlan | null>(null);
  const [curriculum, setCurriculum] = useState<any[]>([]);

  useEffect(() => {
    const fetchCurriculum = async () => {
      const db = getDB();
      if (!db) return;
      const result = await db.query('SELECT * FROM competencies WHERE grade_level = ?', [grade]);
      if (result.values) setCurriculum(result.values);
    };
    fetchCurriculum();
  }, [grade]);

  const generatePlan = async () => {
    if (!topic) return;
    setLoading(true);
    
    // In a real-world scenario, this calls a Supabase Edge Function with OpenAI/Gemini
    // For now, we provide a clean, structured template based on the teacher's input
    setTimeout(() => {
      const generated: LessonPlan = {
        topic,
        grade,
        subject,
        outcomes: [
          `Learners should be able to master the core concepts of ${topic}.`,
          `Learners should demonstrate practical application of ${subject} in Grade ${grade}.`
        ],
        activities: [
          { step: 1, description: 'Introduction: Group discussion on existing knowledge.' },
          { step: 2, description: 'Core Activity: Guided practice and experimentation.' },
          { step: 3, description: 'Plenary: Summary of key findings and peer assessment.' }
        ],
        rubric: [
          { level: 'Exceeding', criteria: 'Demonstrates deep mastery and can mentor others.' },
          { level: 'Meeting', criteria: 'Competently performs all required tasks.' },
          { level: 'Approaching', criteria: 'Needs occasional guidance to complete tasks.' },
          { level: 'Below', criteria: 'Requires significant support to meet basic strands.' }
        ]
      };
      setPlan(generated);
      setLoading(false);
    }, 2000);
  };

  const savePlan = async () => {
    if (!plan) return;
    const db = getDB();
    if (!db) return;

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    try {
      await db.run(
        'INSERT INTO lessons (id, topic, subject_id, learning_outcomes, activities, rubric, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, plan.topic, plan.subject, JSON.stringify(plan.outcomes), JSON.stringify(plan.activities), JSON.stringify(plan.rubric), now]
      );

      await SyncManager.queueAction('lessons', 'INSERT', {
        id,
        topic: plan.topic,
        subject_id: plan.subject,
        learning_outcomes: plan.outcomes,
        activities: plan.activities,
        rubric: plan.rubric,
        created_at: now
      });
      
      alert('Lesson plan synchronized and saved locally!');
      setPlan(null);
      setTopic('');
    } catch (err) {
      console.error('Save Plan Error:', err);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">AI Curriculum Designer</h1>
          <p className="text-muted-foreground mt-1">Natively integrated with the KICD Competency Framework.</p>
        </div>
        {plan && (
          <button 
            onClick={() => setPlan(null)}
            className="flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft size={16} />
            Start New Draft
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {!plan ? (
          <motion.div 
            key="form"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            <div className="lg:col-span-2 bg-card rounded-2xl border border-border shadow-xl shadow-primary/5 p-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Subject Area</label>
                    <select 
                      className="w-full bg-muted/50 border-none rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-primary/20 outline-none transition-all cursor-pointer"
                      value={subject} 
                      onChange={(e) => setSubject(e.target.value)}
                    >
                      <option>Mathematics</option>
                      <option>English Activities</option>
                      <option>Science & Technology</option>
                      <option>Social Studies</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Level</label>
                    <div className="grid grid-cols-3 gap-2">
                      {['4', '5', '6'].map(g => (
                        <button 
                          key={g}
                          onClick={() => setGrade(g)}
                          className={cn(
                            "py-2.5 rounded-lg text-sm font-bold transition-all border",
                            grade === g ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20" : "bg-muted/30 border-transparent text-muted-foreground hover:bg-muted"
                          )}
                        >
                          Grade {g}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Lesson Topic</label>
                  <textarea 
                    placeholder="Enter the specific topic or focus of the lesson..." 
                    className="w-full bg-muted/50 border-none rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-primary/20 outline-none transition-all min-h-[160px] resize-none"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex items-center justify-center border-t border-border pt-8">
                <button 
                  onClick={generatePlan}
                  disabled={!topic || loading}
                  className={cn(
                    "relative group flex items-center gap-3 bg-foreground text-background px-8 py-4 rounded-2xl font-bold transition-all hover:scale-105 active:scale-95 disabled:opacity-50",
                    loading && "bg-muted text-muted-foreground"
                  )}
                >
                  {loading ? (
                    <>
                      <Loader2 className="animate-spin" size={20} />
                      <span>Processing Curriculum...</span>
                    </>
                  ) : (
                    <>
                      <Wand2 size={20} />
                      <span>Synthesize Lesson Plan</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="bg-card rounded-2xl border border-border p-6 h-fit">
              <div className="flex items-center gap-2 mb-6">
                <Layout size={18} className="text-primary" />
                <h4 className="font-bold text-sm uppercase tracking-widest">Curriculum Strands</h4>
              </div>
              <div className="space-y-3">
                {curriculum.length > 0 ? curriculum.map((c, i) => (
                  <div key={i} className="p-3 bg-muted/30 rounded-lg text-xs font-medium text-muted-foreground border border-transparent hover:border-primary/20 cursor-help transition-all">
                    {c.description}
                  </div>
                )) : (
                  <div className="p-4 text-center text-xs text-muted-foreground italic border border-dashed border-border rounded-lg">
                    No strands imported for Grade {grade} yet.
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="plan"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            {/* Same Plan Result UI as before, but with the new generated content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-card rounded-2xl border border-border shadow-sm p-8">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-primary/10 text-primary rounded-xl">
                      <BrainCircuit size={24} />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold">{plan.topic}</h3>
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{plan.subject} • Grade {plan.grade}</p>
                    </div>
                  </div>

                  <div className="space-y-8">
                    <section>
                      <div className="flex items-center gap-2 mb-4">
                        <Target size={18} className="text-primary" />
                        <h4 className="font-bold text-sm uppercase tracking-widest">Learning Outcomes</h4>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {plan.outcomes.map((o, i) => (
                          <div key={i} className="flex gap-3 p-4 bg-muted/30 rounded-xl text-sm font-medium border border-transparent hover:border-primary/20 transition-all">
                            <div className="mt-0.5"><CheckCircle2 size={16} className="text-emerald-500" /></div>
                            {o}
                          </div>
                        ))}
                      </div>
                    </section>

                    <section>
                      <div className="flex items-center gap-2 mb-4">
                        <BookOpen size={18} className="text-primary" />
                        <h4 className="font-bold text-sm uppercase tracking-widest">Implementation Steps</h4>
                      </div>
                      <div className="space-y-4">
                        {plan.activities.map((a, i) => (
                          <div key={i} className="flex gap-4 group">
                            <div className="flex flex-col items-center">
                              <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs shrink-0 shadow-lg shadow-primary/20">
                                {a.step}
                              </div>
                              {i < plan.activities.length - 1 && <div className="w-0.5 h-full bg-border my-1 group-hover:bg-primary/30 transition-colors" />}
                            </div>
                            <div className="pb-6">
                              <p className="text-sm font-medium leading-relaxed">{a.description}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="bg-card rounded-2xl border border-border shadow-sm p-6">
                  <div className="flex items-center gap-2 mb-6">
                    <ListChecks size={18} className="text-primary" />
                    <h4 className="font-bold text-sm uppercase tracking-widest">Assessment Rubric</h4>
                  </div>
                  <div className="space-y-3">
                    {plan.rubric.map((r, i) => (
                      <div key={i} className="p-4 rounded-xl bg-muted/30 border border-transparent hover:bg-muted/50 transition-all">
                        <span className={cn(
                          "text-[10px] font-bold uppercase tracking-widest block mb-1",
                          r.level === 'Exceeding' ? "text-emerald-600" : "text-primary"
                        )}>
                          {r.level} Expectations
                        </span>
                        <p className="text-xs font-medium text-muted-foreground leading-relaxed">{r.criteria}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <button 
                  onClick={savePlan}
                  className="w-full flex items-center justify-center gap-3 bg-primary text-primary-foreground p-5 rounded-2xl font-bold shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  <Save size={20} />
                  Archive Lesson Plan
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Planner;
