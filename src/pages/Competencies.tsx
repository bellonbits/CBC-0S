import React, { useState, useEffect } from 'react';
import { 
  Target, Search, BookOpen, Layers, 
  ChevronRight, BrainCircuit, Lightbulb, CheckCircle2
} from 'lucide-react';
import { cn } from '../lib/utils';
import { getDB } from '../lib/sqlite';

const Competencies: React.FC = () => {
  const [subjects, setSubjects] = useState<any[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<any>(null);
  const [competencies, setCompetencies] = useState<any[]>([]);
  const [grade, setGrade] = useState('4');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      const db = getDB();
      if (!db) {
        setLoading(false);
        return;
      }

      const subResult = await db.query('SELECT * FROM subjects');
      if (subResult.values && subResult.values.length > 0) {
        setSubjects(subResult.values);
        setSelectedSubject(subResult.values[0]);
      }
      setLoading(false);
    };
    init();
  }, []);

  useEffect(() => {
    const fetchCompetencies = async () => {
      if (!selectedSubject) return;
      const db = getDB();
      if (!db) return;
      const result = await db.query('SELECT * FROM competencies WHERE subject_id = ? AND grade_level = ?', [selectedSubject.id, grade]);
      if (result.values) setCompetencies(result.values);
    };
    fetchCompetencies();
  }, [selectedSubject, grade]);

  if (loading) return <div className="p-8 text-center font-bold text-muted-foreground">Synchronizing KICD Framework...</div>;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">CBC Framework</h1>
          <p className="text-muted-foreground mt-1">Official Standardized Competency Mapping for Primary School.</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-1 flex gap-1 shadow-sm">
          {['4', '5', '6'].map(g => (
            <button 
              key={g} 
              onClick={() => setGrade(g)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-bold transition-all",
                grade === g ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:bg-muted"
              )}
            >
              Grade {g}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Navigation Rail */}
        <div className="lg:col-span-1 space-y-2">
          {subjects.map((item) => (
            <button 
              key={item.id}
              onClick={() => setSelectedSubject(item)}
              className={cn(
                "w-full flex items-center justify-between p-4 rounded-xl transition-all",
                selectedSubject?.id === item.id 
                  ? "bg-primary/10 text-primary border border-primary/20" 
                  : "hover:bg-muted text-muted-foreground"
              )}
            >
              <div className="flex items-center gap-3">
                <BookOpen size={18} />
                <span className="font-bold text-sm">{item.name}</span>
              </div>
              <ChevronRight size={16} />
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="lg:col-span-3 space-y-6">
          {selectedSubject ? (
            <div className="bg-card rounded-2xl border border-border p-8 shadow-sm min-h-[400px]">
              <div className="flex items-center gap-3 mb-8">
                <div className="p-3 bg-primary text-white rounded-xl shadow-lg shadow-primary/20">
                  <Target size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold">{selectedSubject.name}</h3>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">National Curriculum Strand Mapping • Grade {grade}</p>
                </div>
              </div>

              <div className="space-y-6">
                {competencies.length > 0 ? competencies.map((comp) => (
                  <div key={comp.id} className="group p-6 bg-muted/30 rounded-2xl border border-transparent hover:border-primary/20 transition-all">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <Layers className="text-primary" size={20} />
                        <h4 className="font-bold text-lg">{comp.code || 'STRAND'}</h4>
                      </div>
                    </div>

                    <div className="space-y-3 pt-4 border-t border-border/50">
                      <div className="flex gap-4 p-4 bg-card/50 rounded-xl border border-transparent hover:border-primary/10 transition-all">
                        <BrainCircuit size={18} className="text-primary mt-1" />
                        <div>
                          <h5 className="font-bold text-sm mb-1">Expected Learning Outcome</h5>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {comp.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )) : (
                  <div className="py-20 text-center flex flex-col items-center justify-center space-y-4">
                    <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center text-muted-foreground">
                      <Layers size={32} />
                    </div>
                    <div>
                      <h4 className="font-bold text-muted-foreground">No Strands Found</h4>
                      <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                        The competency mapping for {selectedSubject.name} in Grade {grade} has not been synchronized with the Ministry server yet.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground italic">
              Select a learning area to view the framework.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Competencies;
