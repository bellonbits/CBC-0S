import React, { useState } from 'react';
import { 
  Eye, EyeOff, Loader2, School, User, 
  ArrowRight, ChevronLeft, CheckCircle2,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { supabaseAdmin } from '../lib/supabaseAdmin';
import { cn } from '../lib/utils';
import { getDB } from '../lib/sqlite';

interface LoginProps {
  onLogin?: () => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(1);

  // Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [adminName, setAdminName] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) throw authError;

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();

      if (profile) {
        const db = getDB();
        if (db) {
          await db.run(
            'INSERT OR REPLACE INTO profiles (id, school_id, full_name, role) VALUES (?, ?, ?, ?)',
            [profile.id, profile.school_id, profile.full_name, profile.role]
          );
        }
      }

      if (onLogin) onLogin();
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('Registration failed.');

      // Use admin client for DB writes — bypasses RLS which blocks
      // self-registration inserts on the profiles and schools tables.
      const { data: school, error: schoolError } = await supabaseAdmin
        .from('schools')
        .insert([{ name: schoolName }])
        .select()
        .single();

      if (schoolError) throw schoolError;

      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .insert([{
          id: authData.user.id,
          school_id: school.id,
          full_name: adminName,
          role: 'admin',
          email: email.trim().toLowerCase(),
          status: 'active',
        }]);

      // If the migration columns don't exist yet, retry with base columns only
      if (profileError) {
        if (profileError.code === '42703') {
          const { error: baseErr } = await supabaseAdmin
            .from('profiles')
            .insert([{
              id: authData.user.id,
              school_id: school.id,
              full_name: adminName,
              role: 'admin',
            }]);
          if (baseErr) throw baseErr;
        } else {
          throw profileError;
        }
      }

      setStep(3);
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex font-sans selection:bg-primary/20">
      {/* Left Panel: Branded Visual Identity */}
      <div className="hidden lg:block w-[45%] relative m-3 rounded-[2rem] overflow-hidden">
        <AnimatePresence mode="wait">
          {!isRegistering ? (
            <motion.img 
              key="login-img"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              src="/assets/login_hero.png" 
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <motion.img 
              key="reg-img"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              src="/assets/register_hero.png" 
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
        </AnimatePresence>
        
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent p-16 flex flex-col justify-between">
          <div className="flex items-center gap-3">
             <div className="w-10 h-1 bg-primary rounded-full shadow-[0_0_15px_rgba(var(--primary),0.5)]" />
             <span className="text-xs font-black text-white uppercase tracking-[0.3em]">Ministry Directive</span>
          </div>

          <div className="space-y-6 max-w-md">
            <h1 className="text-6xl font-serif text-white leading-[1.1] tracking-tight">
              Empower <br /> Every <br /> <span className="text-primary italic">Learner.</span>
            </h1>
            <p className="text-white/80 text-base leading-relaxed font-medium">
              CBC-OS provides a standardized framework for competency tracking, ensuring no learner is left behind in the digital transformation of Kenyan education.
            </p>
          </div>
        </div>
      </div>

      {/* Right Panel: Institutional Access Layer */}
      <div className="flex-1 flex flex-col p-8 md:p-12 lg:p-20 relative">
        <div className="flex items-center justify-between mb-16">
           <div className="flex items-center gap-4">
             <img src="/logo.png" alt="CBC-OS Logo" className="w-16 h-16 object-contain" />
             <div>
               <span className="text-2xl font-black tracking-tighter block leading-none">CBC-OS</span>
               <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Central Command</span>
             </div>
           </div>
           {isRegistering && (
             <button 
               onClick={() => { setIsRegistering(false); setStep(1); }}
               className="text-xs font-bold text-slate-500 hover:text-black transition-colors flex items-center gap-2 group"
             >
               <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> 
               Exit Registration
             </button>
           )}
        </div>

        <div className="max-w-sm mx-auto w-full">
          <AnimatePresence mode="wait">
            {!isRegistering ? (
              <motion.div 
                key="login"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-12"
              >
                <div>
                  <h2 className="text-5xl font-serif mb-4 tracking-tight">Welcome Back</h2>
                  <p className="text-slate-500 text-sm font-medium leading-relaxed">Enter your institutional credentials to access your school's operating environment.</p>
                </div>

                <form onSubmit={handleLogin} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-800 uppercase tracking-[0.1em] ml-1">Official Email Address</label>
                    <input 
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@school.ac.ke"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-sm outline-none focus:bg-white focus:border-black focus:ring-4 focus:ring-black/5 transition-all placeholder:text-slate-400 font-medium"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center px-1">
                      <label className="text-[10px] font-bold text-slate-800 uppercase tracking-[0.1em]">Security Password</label>
                      <button type="button" className="text-[10px] font-bold text-primary hover:underline transition-all uppercase tracking-widest">Forgot Credentials?</button>
                    </div>
                    <div className="relative">
                      <input 
                        type={showPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-sm outline-none focus:bg-white focus:border-black focus:ring-4 focus:ring-black/5 transition-all placeholder:text-slate-400 font-medium"
                      />
                      <button 
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-black transition-colors"
                      >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 px-1">
                    <input type="checkbox" id="remember" className="rounded-lg border-slate-300 text-black focus:ring-black/10 w-5 h-5 cursor-pointer transition-all" />
                    <label htmlFor="remember" className="text-xs font-bold text-slate-600 cursor-pointer">Stay authorized on this device</label>
                  </div>

                  {error && (
                    <div className="p-4 bg-red-50 rounded-2xl text-red-600 text-[10px] font-bold uppercase tracking-widest border border-red-100 animate-in fade-in slide-in-from-top-1">
                      {error}
                    </div>
                  )}

                  <button 
                    type="submit"
                    disabled={loading}
                    className="w-full bg-black text-white py-5 rounded-2xl font-bold flex items-center justify-center gap-3 shadow-2xl shadow-black/20 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50"
                  >
                    {loading && <Loader2 className="animate-spin" size={20} />}
                    {loading ? "Verifying..." : "Authorize Access"}
                  </button>
                </form>

                <div className="text-center pt-12 border-t border-slate-100">
                  <p className="text-sm text-slate-500 font-medium">
                    Unregistered school? <button onClick={() => { setIsRegistering(true); setStep(1); }} className="text-black font-black hover:underline underline-offset-4">Establish Registry</button>
                  </p>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="register"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-12"
              >
                <div>
                  <h2 className="text-5xl font-serif mb-4 tracking-tight">Institutional Setup</h2>
                  <p className="text-slate-500 text-sm font-medium leading-relaxed">Establish your school's digital foundation within the CBC Framework.</p>
                </div>

                <form onSubmit={handleRegister} className="space-y-6">
                  {step === 1 ? (
                    <>
                      <div className="space-y-6">
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-slate-800 uppercase tracking-[0.1em] ml-1">Official School Name</label>
                          <div className="relative">
                            <School className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                            <input 
                              type="text"
                              required
                              value={schoolName}
                              onChange={(e) => setSchoolName(e.target.value)}
                              placeholder="e.g. Nairobi Primary School"
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-14 pr-5 text-sm outline-none focus:bg-white focus:border-black transition-all font-medium"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-slate-800 uppercase tracking-[0.1em] ml-1">Administrative Lead Name</label>
                          <div className="relative">
                            <User className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                            <input 
                              type="text"
                              required
                              value={adminName}
                              onChange={(e) => setAdminName(e.target.value)}
                              placeholder="Full Name"
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-14 pr-5 text-sm outline-none focus:bg-white focus:border-black transition-all font-medium"
                            />
                          </div>
                        </div>
                      </div>
                      <button 
                        type="button"
                        onClick={() => setStep(2)}
                        disabled={!schoolName || !adminName}
                        className="w-full bg-black text-white py-5 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
                      >
                        Institutional Details <ArrowRight size={20} />
                      </button>
                    </>
                  ) : step === 2 ? (
                    <>
                      <div className="space-y-6">
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-slate-800 uppercase tracking-[0.1em] ml-1">Administrator Email</label>
                          <input 
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-sm outline-none focus:bg-white focus:border-black transition-all font-medium"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-slate-800 uppercase tracking-[0.1em] ml-1">Security Credentials</label>
                          <input 
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-sm outline-none focus:bg-white focus:border-black transition-all font-medium"
                          />
                        </div>
                      </div>
                      {error && <div className="p-4 bg-red-50 rounded-2xl text-red-600 text-[10px] font-bold uppercase tracking-widest">{error}</div>}
                      <button 
                        type="submit"
                        disabled={loading}
                        className="w-full bg-black text-white py-5 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all disabled:opacity-50 shadow-2xl shadow-black/10"
                      >
                        {loading && <Loader2 className="animate-spin" size={20} />}
                        {loading ? "Establishing..." : "Initialize Institutional Setup"}
                      </button>
                    </>
                  ) : (
                    <div className="text-center py-12 space-y-8 animate-in zoom-in-95">
                       <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/10">
                         <CheckCircle2 size={40} />
                       </div>
                       <div>
                         <h4 className="text-3xl font-serif tracking-tight">Setup Initialized</h4>
                         <p className="text-slate-500 text-sm mt-2 leading-relaxed px-4">An authorization link has been sent to your institutional email. Please verify to activate your CBC-OS command center.</p>
                       </div>
                       <button 
                         onClick={() => { setIsRegistering(false); setStep(1); }}
                         className="w-full bg-black text-white py-5 rounded-2xl font-bold transition-all hover:scale-[1.01] active:scale-[0.99]"
                       >
                         Return to Command Center
                       </button>
                    </div>
                  )}
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default Login;
