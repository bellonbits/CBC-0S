import React, { useState } from 'react';
import { 
  MessageSquare, Search, Send, User, 
  MoreVertical, Phone, Video, Paperclip, Smile
} from 'lucide-react';
import { cn } from '../lib/utils';

const Messages: React.FC = () => {
  const [chats, setChats] = useState<any[]>([]);
  const [selectedChat, setSelectedChat] = useState<any>(null);

  return (
    <div className="h-[calc(100vh-var(--header-height)-4rem)] flex bg-card rounded-2xl border border-border overflow-hidden shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Sidebar */}
      <div className="w-80 border-r border-border flex flex-col bg-muted/5">
        <div className="p-4 border-b border-border">
          <h3 className="font-bold text-lg mb-4">Communications</h3>
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={16} />
            <input 
              placeholder="Search conversations..." 
              className="w-full pl-10 pr-4 py-2 bg-muted/50 border-none rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {chats.length > 0 ? chats.map((chat) => (
            <div key={chat.id} onClick={() => setSelectedChat(chat)} className="p-4 flex gap-3 hover:bg-muted/50 cursor-pointer transition-all relative border-b border-border/50">
              <div className="relative">
                <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                  {chat.name.split(' ').map((n: string) => n[0]).join('')}
                </div>
                {chat.online && <div className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start mb-0.5">
                  <h5 className="font-bold text-sm truncate pr-2">{chat.name}</h5>
                  <span className="text-[10px] font-bold text-muted-foreground">{chat.time}</span>
                </div>
                <p className="text-xs text-muted-foreground truncate">{chat.lastMsg}</p>
              </div>
            </div>
          )) : (
            <div className="p-8 text-center text-muted-foreground text-sm font-medium">
              No active conversations.
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col items-center justify-center bg-muted/5">
        {!selectedChat ? (
          <div className="text-center space-y-4 max-w-xs">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto text-muted-foreground">
              <MessageSquare size={32} />
            </div>
            <div>
              <h3 className="font-bold text-lg">Secure Parent Portal</h3>
              <p className="text-xs text-muted-foreground mt-1">Select a conversation from the directory to start coordinating with parents.</p>
            </div>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col">
            <div className="p-4 border-b border-border flex items-center justify-between bg-white/50 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                  {selectedChat.name.split(' ').map((n: string) => n[0]).join('')}
                </div>
                <div>
                  <h4 className="font-bold text-sm">{selectedChat.name}</h4>
                  <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Active Now</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button className="p-2 hover:bg-muted rounded-lg text-muted-foreground transition-all"><Video size={18} /></button>
                <button className="p-2 hover:bg-muted rounded-lg text-muted-foreground transition-all"><Phone size={18} /></button>
                <button className="p-2 hover:bg-muted rounded-lg text-muted-foreground transition-all"><MoreVertical size={18} /></button>
              </div>
            </div>

            <div className="flex-1 p-6 overflow-y-auto space-y-6 bg-muted/5">
              <div className="flex justify-center">
                <span className="px-3 py-1 bg-muted rounded-full text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Beginning of History</span>
              </div>
            </div>

            <div className="p-4 border-t border-border bg-white">
              <div className="flex items-center gap-3">
                <button className="p-2 hover:bg-muted rounded-lg text-muted-foreground transition-all"><Paperclip size={20} /></button>
                <div className="flex-1 relative">
                  <input 
                    placeholder="Type your message..." 
                    className="w-full pl-4 pr-10 py-3 bg-muted/50 border-none rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                  <button className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"><Smile size={20} /></button>
                </div>
                <button className="p-3 bg-primary text-white rounded-xl shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all">
                  <Send size={20} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Messages;
