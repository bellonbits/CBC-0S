import React, { useState, useEffect } from 'react';
import { 
  BarChart3, Download, FileText, TrendingUp, 
  ArrowUpRight, ArrowDownRight, Calendar, Filter,
  PieChart as PieIcon
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, AreaChart, Area 
} from 'recharts';
import { getDB } from '../lib/sqlite';

const Reports: React.FC = () => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const db = getDB();
      if (!db) return;
      
      // In a production app, we would aggregate assessment_scores here
      // For now, we clear the mock data and leave it ready for real aggregation
      setData([]);
      setLoading(false);
    };
    fetchData();
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Academic Reports</h1>
          <p className="text-muted-foreground mt-1">High-level analysis of classroom achievement and curriculum coverage.</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 bg-card border border-border px-4 py-2 rounded-lg text-sm font-bold text-muted-foreground hover:bg-muted transition-all">
            <Calendar size={18} />
            2026 Term 1
          </button>
          <button className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-bold shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity">
            <Download size={18} />
            Export PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-card p-6 rounded-2xl border border-border shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600"><TrendingUp size={20} /></div>
            <div className="flex items-center gap-1 text-muted-foreground text-xs font-bold bg-muted px-2 py-1 rounded-full">
              Real-time
            </div>
          </div>
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Avg. Mastery Level</p>
          <h2 className="text-2xl font-bold mt-1">0.0 / 4.0</h2>
        </div>
        
        <div className="bg-card p-6 rounded-2xl border border-border shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2.5 rounded-lg bg-primary/10 text-primary"><FileText size={20} /></div>
            <div className="flex items-center gap-1 text-primary text-xs font-bold bg-primary/5 px-2 py-1 rounded-full">
               0% Coverage
            </div>
          </div>
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Curriculum Progress</p>
          <h2 className="text-2xl font-bold mt-1">0 Strands</h2>
        </div>

        <div className="bg-card p-6 rounded-2xl border border-border shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2.5 rounded-lg bg-amber-50 text-amber-600"><BarChart3 size={20} /></div>
            <div className="flex items-center gap-1 text-amber-600 text-xs font-bold bg-amber-50 px-2 py-1 rounded-full">
               Waiting
            </div>
          </div>
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Pending Assessments</p>
          <h2 className="text-2xl font-bold mt-1">0 Students</h2>
        </div>
      </div>

      <div className="bg-card p-8 rounded-2xl border border-border shadow-sm min-h-[500px] flex flex-col">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="font-bold text-lg">Year-over-Year Performance</h3>
            <p className="text-xs text-muted-foreground">Mastery levels across core learning areas.</p>
          </div>
        </div>
        
        {data.length > 0 ? (
          <div style={{ height: 400, width: '100%', minHeight: 400, position: 'relative' }}>
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="colorMath" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} domain={[0, 4]} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Area type="monotone" dataKey="math" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorMath)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center text-muted-foreground">
              <PieIcon size={32} />
            </div>
            <div>
              <h4 className="font-bold">No Performance Data Yet</h4>
              <p className="text-xs text-muted-foreground max-w-[200px] mx-auto mt-1">Start scoring assessments to see competency trends visualized here.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;
