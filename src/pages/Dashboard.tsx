import React, { useState, useEffect } from 'react';
import { 
  Users, UserCheck, GraduationCap, ClipboardCheck, 
  TrendingUp, MoreVertical, Download, Filter,
  Search, Eye, ArrowUpRight, Cloud
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, PieChart, Pie, Cell, Legend 
} from 'recharts';
import { cn } from '../lib/utils';
import { getDB } from '../lib/sqlite';
import { SyncManager } from '../lib/SyncManager';

// --- Types & Data ---
const distributionData = [
  { name: 'Exceeding', value: 25, color: 'hsl(var(--primary))' },
  { name: 'Meeting', value: 45, color: '#3b82f6' },
  { name: 'Approaching', value: 20, color: '#93c5fd' },
  { name: 'Below', value: 10, color: '#e2e8f0' },
];

const MetricCard = ({ title, value, icon: Icon, color, trend }: any) => (
  <div className="bg-card p-6 rounded-xl border border-border shadow-sm hover:shadow-md transition-shadow">
    <div className="flex justify-between items-start mb-4">
      <div className={cn("p-2.5 rounded-lg bg-primary/10 text-primary")}>
        <Icon size={22} />
      </div>
      {trend && (
        <div className="flex items-center gap-1 text-emerald-600 text-xs font-bold bg-emerald-50 px-2 py-1 rounded-full">
          <ArrowUpRight size={14} />
          {trend}
        </div>
      )}
    </div>
    <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{title}</p>
    <h2 className="text-2xl font-bold mt-1">{value}</h2>
  </div>
);

const Dashboard: React.FC = () => {
  const [students, setStudents] = useState<any[]>([]);
  const [syncing, setSyncing] = useState(false);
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
    if (result.values && result.values.length > 0) {
      setStudents(result.values);
    } else {
      setStudents([]);
    }
    setLoading(false);
  };

  const updateScore = async (id: string) => {
    const db = getDB();
    if (!db) return;

    const student = students.find(s => s.id === id);
    if (!student) return;

    const newScore = Math.min(4, student.score + 1);
    
    // 1. Optimistic Update
    setStudents(prev => prev.map(s => s.id === id ? { ...s, score: newScore } : s));
    setSyncing(true);

    // 2. Local Persistence
    await db.run('UPDATE students SET score = ?, updated_at = ? WHERE id = ?', 
      [newScore, new Date().toISOString(), id]);

    // 3. Queue for Cloud Sync
    await SyncManager.queueAction('students', 'UPDATE', { id, score: newScore });
    
    setTimeout(() => setSyncing(false), 1500);
  };

  if (loading) return <div className="flex items-center justify-center h-full text-muted-foreground font-bold">Synchronizing Command Center...</div>;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Intelligence Dashboard</h1>
          <p className="text-muted-foreground mt-1">Real-time competency tracking for Kenya's Grade 4 East.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors",
            syncing ? "bg-amber-50 text-amber-600 border-amber-200" : "bg-emerald-50 text-emerald-600 border-emerald-200"
          )}>
            <Cloud size={14} className={syncing ? "animate-bounce" : ""} />
            {syncing ? "Syncing Changes..." : "System Synced"}
          </div>
          <button className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-bold shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity">
            <Download size={16} />
            Export Data
          </button>
        </div>
      </div>

      {/* Metric Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard title="Enrollment" value={students.length.toLocaleString()} icon={Users} />
        <MetricCard title="Assessments" value="0" icon={ClipboardCheck} />
        <MetricCard title="Achievement" value="0%" icon={TrendingUp} />
        <MetricCard title="Active Staff" value="1" icon={GraduationCap} />
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card p-6 rounded-xl border border-border shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="font-bold text-lg">Performance Trend</h3>
              <p className="text-xs text-muted-foreground">Competency scores across the current term.</p>
            </div>
            <button className="text-muted-foreground hover:text-foreground"><MoreVertical size={20} /></button>
          </div>
          <div style={{ height: 300, width: '100%', minHeight: 300, position: 'relative' }}>
            {students.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0} debounce={1}>
                <BarChart data={students.map((s, i) => ({ name: `S${i+1}`, score: s.score || 0 }))}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} domain={[0, 4]} />
                  <Tooltip 
                    cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                    contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="score" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-8">
                <TrendingUp size={32} className="text-muted-foreground mb-4 opacity-20" />
                <p className="text-sm text-muted-foreground">No performance data available to visualize.</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-card p-6 rounded-xl border border-border shadow-sm">
          <div className="mb-8">
            <h3 className="font-bold text-lg">CBC Levels</h3>
            <p className="text-xs text-muted-foreground">Class distribution by achievement.</p>
          </div>
          <div style={{ height: 240, width: '100%', minHeight: 240, position: 'relative' }}>
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0} debounce={1}>
              <PieChart>
                <Pie
                  data={distributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {distributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 space-y-2">
            {distributionData.map(item => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: item.color }} />
                  <span className="font-medium text-muted-foreground">{item.name}</span>
                </div>
                <span className="font-bold">{item.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Student Table Section */}
      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <div className="p-6 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h3 className="font-bold text-lg">Student Achievement Registry</h3>
          <div className="flex items-center gap-2">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={16} />
              <input 
                placeholder="Search registry..." 
                className="pl-10 pr-4 py-2 bg-muted/50 border-none rounded-lg text-sm w-64 focus:ring-2 focus:ring-primary/20 transition-all outline-none"
              />
            </div>
            <button className="p-2 hover:bg-muted rounded-lg transition-colors"><Filter size={18} /></button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-muted/30 text-muted-foreground font-bold uppercase text-[10px] tracking-widest">
                <th className="px-6 py-4">Student Identity</th>
                <th className="px-6 py-4">Classroom</th>
                <th className="px-6 py-4">Current Level</th>
                <th className="px-6 py-4">Score</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {students.length > 0 ? students.map((student) => (
                <tr key={student.id} className="hover:bg-muted/30 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                        {student.full_name.split(' ').map((n: string) => n[0]).join('')}
                      </div>
                      <span className="font-semibold text-foreground">{student.full_name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">{student.class_id || 'N/A'}</td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-tighter",
                      student.level === 'Exceeding' ? "bg-emerald-100 text-emerald-700" :
                      student.level === 'Meeting' ? "bg-blue-100 text-blue-700" :
                      student.level === 'Approaching' ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"
                    )}>
                      {student.level || 'Pending'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4].map(star => (
                        <div key={star} className={cn(
                          "w-1.5 h-1.5 rounded-full",
                          star <= student.score ? "bg-primary" : "bg-border"
                        )} />
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "text-xs font-bold",
                      student.status === 'Improving' ? "text-emerald-600" : 
                      student.status === 'Needs Support' ? "text-destructive" : "text-muted-foreground"
                    )}>
                      {student.status || 'No Data'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => updateScore(student.id)}
                        className="p-1.5 hover:bg-primary/10 text-primary rounded-md transition-colors"
                        title="Add Score"
                      >
                        <TrendingUp size={16} />
                      </button>
                      <button className="p-1.5 hover:bg-muted text-muted-foreground rounded-md transition-colors">
                        <Eye size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground font-medium">
                    No students registered in the local command center yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
