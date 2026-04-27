import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, BookOpen, ClipboardCheck, Users, 
  Target, BarChart3, MessageSquare, Settings, LogOut,
  ChevronRight, School
} from 'lucide-react';
import { cn } from '../lib/utils';
import { supabase } from '../lib/supabase';

const SidebarItem = ({ to, icon: Icon, label, badge }: { to: string, icon: any, label: string, badge?: string }) => (
  <NavLink 
    to={to} 
    className={({ isActive }) => cn(
      "group flex items-center justify-between px-3 py-2.5 rounded-lg transition-all duration-200",
      "text-muted-foreground hover:bg-secondary hover:text-foreground",
      isActive && "bg-primary text-primary-foreground shadow-md shadow-primary/20 hover:bg-primary/90 hover:text-primary-foreground"
    )}
  >
    <div className="flex items-center gap-3">
      <Icon size={20} className={cn("transition-transform group-hover:scale-110")} />
      <span className="font-medium text-sm">{label}</span>
    </div>
    {badge ? (
      <span className="bg-destructive text-[10px] px-1.5 py-0.5 rounded-full text-white font-bold">{badge}</span>
    ) : (
      <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
    )}
  </NavLink>
);

const Sidebar: React.FC = () => {
  return (
    <aside className="w-[280px] bg-card border-r border-border flex flex-col h-screen sticky top-0">
      <div className="p-6 border-b border-border">
        <div className="flex items-center gap-4">
          <img src="/logo.png" alt="CBC-OS Logo" className="w-12 h-12 object-contain" />
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground leading-none">CBC-OS</h1>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold mt-1">Standard Intelligence</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-8 overflow-y-auto">
        <div className="space-y-1">
          <p className="px-3 text-[10px] font-bold text-muted-foreground/60 uppercase tracking-wider mb-2">Academic Core</p>
          <SidebarItem to="/" icon={LayoutDashboard} label="Dashboard" />
          <SidebarItem to="/planner" icon={BookOpen} label="Lesson Planner" />
          <SidebarItem to="/assessments" icon={ClipboardCheck} label="Assessments" badge="4" />
          <SidebarItem to="/students" icon={Users} label="Student Directory" />
          <SidebarItem to="/competencies" icon={Target} label="CBC Framework" />
        </div>

        <div className="space-y-1">
          <p className="px-3 text-[10px] font-bold text-muted-foreground/60 uppercase tracking-wider mb-2">Insights & Tools</p>
          <SidebarItem to="/reports" icon={BarChart3} label="Performance Reports" />
          <SidebarItem to="/messages" icon={MessageSquare} label="Parent Comms" />
          <SidebarItem to="/settings" icon={Settings} label="Settings" />
        </div>
      </nav>

      <div className="p-4 border-t border-border">
        <div className="bg-muted/50 rounded-xl p-4 mb-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] font-semibold text-foreground">Offline Sync Ready</span>
          </div>
          <div className="w-full bg-border h-1.5 rounded-full overflow-hidden">
            <div className="bg-primary w-full h-full" />
          </div>
        </div>
        
        <button 
          onClick={() => supabase.auth.signOut()}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-semibold text-destructive hover:bg-destructive/10 transition-colors"
        >
          <LogOut size={18} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
