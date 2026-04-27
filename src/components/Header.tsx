import React from 'react';
import { Bell, Search, User, ChevronDown, Settings, HelpCircle, UserCircle } from 'lucide-react';
import { cn } from '../lib/utils';

const Header: React.FC = () => {
  return (
    <header className="h-[70px] bg-card/80 backdrop-blur-md border-b border-border sticky top-0 z-40 px-8 flex items-center justify-between">
      <div className="flex items-center gap-6">
        <img src="/logo.png" alt="CBC-OS" className="h-12 w-auto object-contain" />
        <div className="relative group w-80 hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={18} />
          <input 
            type="text" 
            placeholder="Search Intelligence Command..." 
            className="w-full bg-muted/50 border border-transparent focus:border-primary/20 focus:bg-background pl-10 pr-4 py-2 rounded-xl text-sm transition-all outline-none"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-50">
            <kbd className="text-[10px] bg-muted px-1.5 py-0.5 rounded border border-border font-sans font-bold">⌘</kbd>
            <kbd className="text-[10px] bg-muted px-1.5 py-0.5 rounded border border-border font-sans font-bold">K</kbd>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button className="p-2.5 text-muted-foreground hover:bg-secondary rounded-xl transition-all relative group">
          <Bell size={20} className="group-hover:rotate-12 transition-transform" />
          <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-destructive border-2 border-card rounded-full" />
        </button>

        <div className="h-6 w-px bg-border mx-2" />

        <div className="flex items-center gap-3 pl-2 group cursor-pointer hover:opacity-80 transition-opacity">
          <div className="flex flex-col items-end">
            <span className="text-sm font-bold text-foreground">School Admin</span>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Central Command</span>
          </div>
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-blue-400 p-[2px]">
              <div className="w-full h-full bg-card rounded-[10px] flex items-center justify-center overflow-hidden">
                <div className="w-full h-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                  SA
                </div>
              </div>
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 border-2 border-card rounded-full" />
          </div>
          <ChevronDown size={16} className="text-muted-foreground group-hover:translate-y-0.5 transition-transform" />
        </div>
      </div>

      <style>{`
        header {
          box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.05);
        }
      `}</style>
    </header>
  );
};

export default Header;
