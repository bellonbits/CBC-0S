import React, { useState, useEffect, useRef } from 'react';
import {
  UserPlus, Shield, Trash2, X, Loader2, Users,
  CheckCircle2, Copy, Eye, EyeOff, Camera, Phone,
  Mail, MapPin, AlertTriangle, PowerOff, Power,
  Pencil, Lock, KeyRound, UserCircle2, Building2
} from 'lucide-react';
import { cn } from '../lib/utils';
import { supabase } from '../lib/supabase';
import { supabaseAdmin, ensureAvatarsBucket } from '../lib/supabaseAdmin';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Profile {
  id: string;
  school_id: string;
  full_name: string;
  role: string;
  email?: string;
  phone_number?: string;
  avatar_url?: string;
  status?: string;
}

interface School {
  id: string;
  name: string;
  code?: string;
  county?: string;
  logo_url?: string;
}

// ─── Helper ───────────────────────────────────────────────────────────────────

const generatePassword = (): string => {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let pass = 'CBC-';
  for (let i = 0; i < 8; i++) pass += chars[Math.floor(Math.random() * chars.length)];
  return pass;
};

const getInitials = (name: string) =>
  name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

// ─── Sub-components ───────────────────────────────────────────────────────────

const AvatarCircle = ({
  url, name, size = 'md', onClick, uploading
}: { url?: string; name: string; size?: 'sm' | 'md' | 'lg'; onClick?: () => void; uploading?: boolean }) => {
  const sizeMap = { sm: 'w-10 h-10 text-xs', md: 'w-14 h-14 text-sm', lg: 'w-24 h-24 text-2xl' };
  return (
    <div
      onClick={onClick}
      className={cn(
        sizeMap[size],
        'relative rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold overflow-hidden shrink-0',
        onClick && 'cursor-pointer group'
      )}
    >
      {url ? (
        <img src={url} alt={name} className="w-full h-full object-cover" />
      ) : (
        <span>{getInitials(name)}</span>
      )}
      {onClick && (
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-2xl">
          {uploading ? (
            <Loader2 size={18} className="text-white animate-spin" />
          ) : (
            <Camera size={18} className="text-white" />
          )}
        </div>
      )}
    </div>
  );
};

const CopyField = ({ label, value, masked = false }: { label: string; value: string; masked?: boolean }) => {
  const [copied, setCopied] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-1.5">
      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{label}</p>
      <div className="flex items-center gap-2 bg-muted/40 rounded-xl px-4 py-3 border border-border">
        <span className={cn('flex-1 text-sm font-mono font-bold', masked && !revealed && 'tracking-widest text-lg leading-none')}>
          {masked && !revealed ? '••••••••••••' : value}
        </span>
        {masked && (
          <button onClick={() => setRevealed(v => !v)} className="text-muted-foreground hover:text-foreground transition-colors">
            {revealed ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
        <button
          onClick={copy}
          className={cn(
            'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all',
            copied ? 'bg-emerald-100 text-emerald-700' : 'bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary'
          )}
        >
          {copied ? <CheckCircle2 size={14} /> : <Copy size={14} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const Settings: React.FC = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [teachers, setTeachers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState('');

  // Add Teacher modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Credentials modal (shown after creation)
  const [showCredentials, setShowCredentials] = useState(false);
  const [createdName, setCreatedName] = useState('');
  const [createdEmail, setCreatedEmail] = useState('');
  const [createdPassword, setCreatedPassword] = useState('');

  // School logo
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Delete confirm
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // School setup recovery (shown when school is missing)
  const [setupSchoolName, setSetupSchoolName] = useState('');
  const [setupCounty, setSetupCounty] = useState('');
  const [settingUp, setSettingUp] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  // Edit own profile
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAvatarFile, setEditAvatarFile] = useState<File | null>(null);
  const [editAvatarPreview, setEditAvatarPreview] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const editAvatarRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    ensureAvatarsBucket();
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setCurrentUserId(user.id);

      // Try admin client (bypasses RLS); fall back to regular client for own profile
      let profileData: Profile | null = null;
      const { data: adminProfile } = await supabaseAdmin
        .from('profiles').select('*').eq('id', user.id).single();

      if (adminProfile) {
        profileData = adminProfile;
      } else {
        const { data: ownProfile } = await supabase
          .from('profiles').select('*').eq('id', user.id).single();
        profileData = ownProfile;
      }

      if (profileData) {
        setProfile({ ...profileData, email: profileData.email || user.email });
      }

      if (profileData?.school_id) {
        const { data: schoolData } = await supabaseAdmin
          .from('schools').select('*').eq('id', profileData.school_id).single();
        setSchool(schoolData);

        const { data: teacherData } = await supabaseAdmin
          .from('profiles').select('*')
          .eq('school_id', profileData.school_id)
          .neq('id', user.id)
          .order('full_name', { ascending: true });
        setTeachers(teacherData || []);
      }
    } catch (err) {
      console.error('Settings load error:', err);
    } finally {
      setLoading(false);
    }
  };

  // ─── School setup recovery ────────────────────────────────────────────────────

  const handleSetupSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setupSchoolName.trim()) return;
    setSettingUp(true);
    setSetupError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated.');

      // Create the school
      const { data: schoolData, error: schoolErr } = await supabaseAdmin
        .from('schools')
        .insert([{ name: setupSchoolName.trim(), county: setupCounty.trim() || null }])
        .select()
        .single();
      if (schoolErr) throw schoolErr;

      // Upsert the admin profile (handles both missing and existing profile)
      const profilePayload: any = {
        id: user.id,
        school_id: schoolData.id,
        full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Admin',
        role: 'admin',
        email: user.email,
        status: 'active',
      };

      const { error: upsertErr } = await supabaseAdmin
        .from('profiles')
        .upsert([profilePayload], { onConflict: 'id' });

      // Retry without migration columns if they don't exist yet
      if (upsertErr?.code === '42703') {
        const { error: baseErr } = await supabaseAdmin
          .from('profiles')
          .upsert([{
            id: user.id,
            school_id: schoolData.id,
            full_name: profilePayload.full_name,
            role: 'admin',
          }], { onConflict: 'id' });
        if (baseErr) throw baseErr;
      } else if (upsertErr) {
        throw upsertErr;
      }

      await loadData();
    } catch (err: any) {
      setSetupError(err.message || 'Setup failed. Please try again.');
    } finally {
      setSettingUp(false);
    }
  };

  // ─── Edit own profile ────────────────────────────────────────────────────────

  const openEditProfile = () => {
    setEditName(profile?.full_name || '');
    setEditPhone(profile?.phone_number || '');
    setEditAvatarFile(null);
    setEditAvatarPreview(null);
    setNewPassword('');
    setConfirmPassword('');
    setProfileError(null);
    setProfileSuccess(false);
    setShowEditProfile(true);
  };

  const handleEditAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEditAvatarFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setEditAvatarPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setProfileError(null);
    setProfileSuccess(false);

    if (newPassword && newPassword !== confirmPassword) {
      setProfileError('Passwords do not match.');
      return;
    }
    if (newPassword && newPassword.length < 8) {
      setProfileError('Password must be at least 8 characters.');
      return;
    }

    setSavingProfile(true);
    try {
      // 1. Upload new avatar if selected
      let avatarUrl = profile.avatar_url || null;
      if (editAvatarFile) {
        const ext = editAvatarFile.name.split('.').pop();
        const path = `profile-avatars/${profile.id}.${ext}`;
        await supabaseAdmin.storage.from('avatars').upload(path, editAvatarFile, { upsert: true });
        const { data: { publicUrl } } = supabaseAdmin.storage.from('avatars').getPublicUrl(path);
        avatarUrl = publicUrl;
      }

      // 2. Update profile row
      const { error: updateError } = await supabaseAdmin
        .from('profiles')
        .update({
          full_name: editName.trim(),
          phone_number: editPhone.trim() || null,
          avatar_url: avatarUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', profile.id);
      if (updateError) throw updateError;

      // 3. Change password if provided
      if (newPassword) {
        const { error: pwdError } = await supabase.auth.updateUser({ password: newPassword });
        if (pwdError) throw pwdError;
      }

      // 4. Reflect changes locally
      setProfile(p => p ? {
        ...p,
        full_name: editName.trim(),
        phone_number: editPhone.trim() || undefined,
        avatar_url: avatarUrl || undefined,
      } : p);

      setProfileSuccess(true);
      setNewPassword('');
      setConfirmPassword('');
      setEditAvatarFile(null);
      setEditAvatarPreview(null);
      setTimeout(() => setShowEditProfile(false), 900);
    } catch (err: any) {
      setProfileError(err.message || 'Failed to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  // ─── Logo upload ────────────────────────────────────────────────────────────

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !school) return;
    setUploadingLogo(true);

    try {
      const ext = file.name.split('.').pop();
      const path = `school-logos/${school.id}.${ext}`;
      await supabaseAdmin.storage.from('avatars').upload(path, file, { upsert: true });
      const { data: { publicUrl } } = supabaseAdmin.storage.from('avatars').getPublicUrl(path);

      await supabaseAdmin.from('schools').update({ logo_url: publicUrl }).eq('id', school.id);
      setSchool(s => s ? { ...s, logo_url: publicUrl } : s);
    } catch (err: any) {
      console.error('Logo upload error:', err);
    } finally {
      setUploadingLogo(false);
    }
  };

  // ─── Add Teacher ────────────────────────────────────────────────────────────

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setAvatarPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const resetAddForm = () => {
    setNewName(''); setNewEmail(''); setNewPhone('');
    setAvatarFile(null); setAvatarPreview(null); setAddError(null);
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setAddError(null);

    // Guard: school must be loaded before creating a teacher
    if (!school) {
      setAddError('School data is not loaded yet. Please wait a moment and try again.');
      setSaving(false);
      return;
    }

    const password = generatePassword();

    try {
      // 1. Create auth user — email_confirm:true skips the confirmation email
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: newEmail.trim().toLowerCase(),
        password,
        email_confirm: true,
        user_metadata: { full_name: newName },
      });
      if (authError) throw authError;

      // 2. Upload avatar if provided
      let avatarUrl: string | null = null;
      if (avatarFile) {
        const ext = avatarFile.name.split('.').pop();
        const path = `teacher-avatars/${authData.user.id}.${ext}`;
        await supabaseAdmin.storage.from('avatars').upload(path, avatarFile, { upsert: true });
        const { data: { publicUrl } } = supabaseAdmin.storage.from('avatars').getPublicUrl(path);
        avatarUrl = publicUrl;
      }

      // 3. Insert profile — try with migration columns first, fall back to base schema
      const fullInsert = await supabaseAdmin.from('profiles').insert([{
        id: authData.user.id,
        school_id: school.id,
        full_name: newName,
        role: 'teacher',
        email: newEmail.trim().toLowerCase(),
        phone_number: newPhone || null,
        avatar_url: avatarUrl,
        status: 'active',
      }]);

      if (fullInsert.error) {
        // If migration columns don't exist yet (code 42703), retry with base columns
        if (fullInsert.error.code === '42703') {
          const { error: baseError } = await supabaseAdmin.from('profiles').insert([{
            id: authData.user.id,
            school_id: school.id,
            full_name: newName,
            role: 'teacher',
            phone_number: newPhone || null,
          }]);
          if (baseError) throw baseError;
        } else {
          throw fullInsert.error;
        }
      }

      // 4. Show credentials
      setCreatedName(newName);
      setCreatedEmail(newEmail.trim().toLowerCase());
      setCreatedPassword(password);
      setShowAddModal(false);
      setShowCredentials(true);
      resetAddForm();
      await loadData();
    } catch (err: any) {
      setAddError(err.message || 'Failed to create teacher account.');
    } finally {
      setSaving(false);
    }
  };

  // ─── Deactivate / Reactivate ────────────────────────────────────────────────

  const handleToggleStatus = async (teacher: Profile) => {
    const next = teacher.status === 'active' ? 'inactive' : 'active';
    await supabaseAdmin.from('profiles').update({ status: next }).eq('id', teacher.id);
    setTeachers(prev => prev.map(t => t.id === teacher.id ? { ...t, status: next } : t));
  };

  // ─── Delete ─────────────────────────────────────────────────────────────────

  const handleDelete = async (teacher: Profile) => {
    const { error } = await supabaseAdmin.auth.admin.deleteUser(teacher.id);
    if (error) { alert('Error: ' + error.message); return; }
    // Profile auto-deletes via ON DELETE CASCADE on auth.users
    setTeachers(prev => prev.filter(t => t.id !== teacher.id));
    setDeletingId(null);
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground font-bold">
        <Loader2 size={24} className="animate-spin mr-3" /> Loading institutional data...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* ── Page Header ── */}
      {(() => {
        const isAdmin = profile?.role === 'admin';
        return (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Institutional Control</h1>
              <p className="text-muted-foreground mt-1">
                {isAdmin
                  ? 'Manage your school profile, teaching staff, and access credentials.'
                  : 'View your school profile and manage your personal settings.'}
              </p>
            </div>
            {isAdmin && (
              <button
                onClick={() => { setShowAddModal(true); resetAddForm(); }}
                className="flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-2xl font-bold shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                <UserPlus size={20} />
                Add Teacher
              </button>
            )}
          </div>
        );
      })()}

      {/* ── School setup recovery (shown if school record is missing) ── */}
      {!school && !loading && (
        <div className="bg-card rounded-3xl border-2 border-dashed border-primary/30 p-8 shadow-sm">
          <div className="max-w-md mx-auto text-center">
            <div className="w-16 h-16 bg-primary/10 text-primary rounded-3xl flex items-center justify-center mx-auto mb-4">
              <Building2 size={28} />
            </div>
            <h3 className="text-xl font-bold mb-2">Set Up Your School</h3>
            <p className="text-sm text-muted-foreground mb-8 leading-relaxed">
              Your account isn't linked to a school yet — this usually means the registration step
              was blocked by a database policy. Enter your school details below to finish setup.
            </p>

            <form onSubmit={handleSetupSchool} className="space-y-4 text-left">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">
                  School Name <span className="text-destructive">*</span>
                </label>
                <input
                  required
                  autoFocus
                  placeholder="e.g. Nairobi Primary School"
                  value={setupSchoolName}
                  onChange={e => setSetupSchoolName(e.target.value)}
                  className="w-full px-4 py-3.5 bg-muted/50 border border-transparent rounded-2xl text-sm font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary/30 outline-none transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">
                  County <span className="text-muted-foreground/50 normal-case">(optional)</span>
                </label>
                <input
                  placeholder="e.g. Nairobi City"
                  value={setupCounty}
                  onChange={e => setSetupCounty(e.target.value)}
                  className="w-full px-4 py-3.5 bg-muted/50 border border-transparent rounded-2xl text-sm font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary/30 outline-none transition-all"
                />
              </div>

              {setupError && (
                <div className="flex items-start gap-3 p-4 bg-destructive/5 border border-destructive/20 rounded-2xl">
                  <AlertTriangle size={15} className="text-destructive mt-0.5 shrink-0" />
                  <p className="text-xs font-medium text-destructive">{setupError}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={settingUp || !setupSchoolName.trim()}
                className="w-full bg-primary text-white py-4 rounded-2xl font-bold shadow-xl shadow-primary/20 flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50"
              >
                {settingUp ? <Loader2 size={18} className="animate-spin" /> : <Building2 size={18} />}
                {settingUp ? 'Setting Up...' : 'Complete School Setup'}
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* ── Left: My Profile + School ── */}
        <div className="lg:col-span-1 space-y-6">

          {/* My Profile card */}
          {profile && (
            <div className="bg-card rounded-3xl border border-border p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-bold text-sm uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                  <UserCircle2 size={15} /> My Profile
                </h4>
                <button
                  onClick={openEditProfile}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted/60 hover:bg-primary/10 hover:text-primary text-muted-foreground text-xs font-bold transition-all"
                >
                  <Pencil size={13} /> Edit
                </button>
              </div>
              <div className="flex items-center gap-4">
                <AvatarCircle url={profile.avatar_url} name={profile.full_name} size="md" />
                <div className="min-w-0">
                  <p className="font-bold text-base truncate">{profile.full_name}</p>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">
                    {profile.role}
                  </p>
                  {profile.email && (
                    <p className="text-xs text-muted-foreground truncate mt-1">{profile.email}</p>
                  )}
                  {profile.phone_number && (
                    <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                      <Phone size={10} />{profile.phone_number}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="bg-card rounded-3xl border border-border p-8 shadow-sm">
            <div className="flex flex-col items-center text-center">
              {/* Logo with upload */}
              <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoChange} />
              <div className="relative mb-4">
                <AvatarCircle
                  url={school?.logo_url}
                  name={school?.name || 'School'}
                  size="lg"
                  onClick={() => logoInputRef.current?.click()}
                  uploading={uploadingLogo}
                />
              </div>

              <h3 className="text-xl font-bold">{school?.name || '—'}</h3>
              {school?.code && (
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mt-1">
                  ID: {school.code}
                </p>
              )}

              <div className="mt-6 w-full pt-6 border-t border-border space-y-4 text-left">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-muted rounded-lg"><MapPin size={16} className="text-primary" /></div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">County</p>
                    <p className="text-sm font-bold">{school?.county || 'Not set'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-muted rounded-lg"><Users size={16} className="text-primary" /></div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">Teaching Staff</p>
                    <p className="text-sm font-bold">{teachers.length + 1} Members</p>
                  </div>
                </div>
                {profile && (
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-muted rounded-lg"><Mail size={16} className="text-primary" /></div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Admin Email</p>
                      <p className="text-sm font-bold truncate">{profile.email || '—'}</p>
                    </div>
                  </div>
                )}
              </div>

              <p className="mt-4 text-[10px] text-muted-foreground italic">
                Click the logo above to update your school's brand image.
              </p>
            </div>
          </div>

          <div className="bg-muted/30 rounded-3xl p-6 border border-transparent hover:border-primary/10 transition-all">
            <div className="flex items-center gap-3 mb-2 text-primary">
              <Shield size={20} />
              <h4 className="font-bold text-sm">Security Compliance</h4>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              All teacher accounts are managed under your school's unique identity. Credentials are hashed and never stored in plaintext.
            </p>
          </div>
        </div>

        {/* ── Right: Teaching Staff ── */}
        <div className="lg:col-span-2">
          <div className="bg-card rounded-3xl border border-border shadow-sm overflow-hidden">
            <div className="p-6 border-b border-border flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg">Teaching Staff</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {teachers.length} teacher{teachers.length !== 1 ? 's' : ''} registered
                </p>
              </div>
              <span className="text-xs font-bold bg-primary/10 text-primary px-3 py-1 rounded-full uppercase tracking-widest">
                {teachers.filter(t => t.status !== 'inactive').length} Active
              </span>
            </div>

            {teachers.length === 0 ? (
              <div className="p-16 text-center text-muted-foreground">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users size={28} />
                </div>
                <h4 className="font-bold mb-1">No Teachers Yet</h4>
                <p className="text-sm">Click "Add Teacher" to create their login credentials.</p>
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {teachers.map((teacher) => (
                  <div key={teacher.id} className="p-5 flex items-center gap-4 hover:bg-muted/20 transition-colors">
                    <AvatarCircle url={teacher.avatar_url} name={teacher.full_name} size="md" />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <h5 className="font-bold text-sm truncate">{teacher.full_name}</h5>
                        <span className={cn(
                          'text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full',
                          teacher.role === 'admin'
                            ? 'bg-purple-100 text-purple-700'
                            : 'bg-blue-100 text-blue-700'
                        )}>
                          {teacher.role}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground font-medium">
                        {teacher.email && (
                          <span className="flex items-center gap-1 truncate">
                            <Mail size={11} />{teacher.email}
                          </span>
                        )}
                        {teacher.phone_number && (
                          <span className="flex items-center gap-1 shrink-0">
                            <Phone size={11} />{teacher.phone_number}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Status badge */}
                    <span className={cn(
                      'text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full shrink-0',
                      teacher.status === 'inactive'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-emerald-100 text-emerald-700'
                    )}>
                      {teacher.status === 'inactive' ? 'Inactive' : 'Active'}
                    </span>

                    {/* Actions — only admins can act, and never on another admin */}
                    <div className="flex items-center gap-1 shrink-0">
                      {profile?.role === 'admin' && teacher.role !== 'admin' ? (
                        <>
                          {/* Deactivate / Reactivate */}
                          <button
                            onClick={() => handleToggleStatus(teacher)}
                            title={teacher.status === 'inactive' ? 'Reactivate' : 'Deactivate'}
                            className={cn(
                              'p-2 rounded-xl transition-all',
                              teacher.status === 'inactive'
                                ? 'text-emerald-600 hover:bg-emerald-50'
                                : 'text-amber-500 hover:bg-amber-50'
                            )}
                          >
                            {teacher.status === 'inactive' ? <Power size={16} /> : <PowerOff size={16} />}
                          </button>

                          {/* Delete (requires confirm) */}
                          {deletingId === teacher.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleDelete(teacher)}
                                className="px-2.5 py-1.5 bg-destructive text-white text-xs font-bold rounded-lg hover:opacity-90 transition-opacity"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setDeletingId(null)}
                                className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setDeletingId(teacher.id)}
                              title="Delete teacher"
                          className="p-2 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                        </>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ══════════ ADD TEACHER MODAL ══════════ */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-md rounded-3xl border border-border p-8 shadow-2xl animate-in zoom-in-95 duration-300 overflow-y-auto max-h-[90vh]">

            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-2xl font-bold">Add Teacher</h3>
                <p className="text-xs text-muted-foreground mt-1">A secure login will be auto-generated.</p>
              </div>
              <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-muted rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>

            {/* Avatar picker */}
            <div className="flex justify-center mb-8">
              <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarSelect} />
              <div
                onClick={() => avatarInputRef.current?.click()}
                className="relative w-24 h-24 rounded-3xl bg-muted border-2 border-dashed border-border hover:border-primary/40 cursor-pointer flex items-center justify-center overflow-hidden group transition-all"
              >
                {avatarPreview ? (
                  <img src={avatarPreview} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center">
                    <Camera size={28} className="text-muted-foreground mx-auto" />
                    <p className="text-[9px] font-bold text-muted-foreground mt-1 uppercase tracking-wide">Photo</p>
                  </div>
                )}
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-3xl">
                  <Camera size={20} className="text-white" />
                </div>
              </div>
            </div>

            <form onSubmit={handleAddTeacher} className="space-y-5">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">
                  Full Name <span className="text-destructive">*</span>
                </label>
                <input
                  autoFocus
                  required
                  placeholder="e.g. Grace Wanjiru"
                  className="w-full px-4 py-3.5 bg-muted/50 border border-transparent rounded-2xl text-sm font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary/30 outline-none transition-all"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">
                  Email Address <span className="text-destructive">*</span>
                </label>
                <input
                  required
                  type="email"
                  placeholder="teacher@school.ac.ke"
                  className="w-full px-4 py-3.5 bg-muted/50 border border-transparent rounded-2xl text-sm font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary/30 outline-none transition-all"
                  value={newEmail}
                  onChange={e => setNewEmail(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">
                  Phone Number <span className="text-muted-foreground/60 normal-case">(optional)</span>
                </label>
                <input
                  type="tel"
                  placeholder="+254 7XX XXX XXX"
                  className="w-full px-4 py-3.5 bg-muted/50 border border-transparent rounded-2xl text-sm font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary/30 outline-none transition-all"
                  value={newPhone}
                  onChange={e => setNewPhone(e.target.value)}
                />
              </div>

              {addError && (
                <div className="flex items-start gap-3 p-4 bg-destructive/5 border border-destructive/20 rounded-2xl">
                  <AlertTriangle size={16} className="text-destructive mt-0.5 shrink-0" />
                  <p className="text-xs font-medium text-destructive">{addError}</p>
                </div>
              )}

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-3.5 rounded-2xl border border-border font-bold text-sm text-muted-foreground hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !newName || !newEmail}
                  className="flex-1 bg-primary text-white py-3.5 rounded-2xl font-bold text-sm shadow-lg shadow-primary/20 flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {saving ? <Loader2 size={18} className="animate-spin" /> : <UserPlus size={18} />}
                  {saving ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════ EDIT PROFILE MODAL ══════════ */}
      {showEditProfile && profile && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-md rounded-3xl border border-border shadow-2xl animate-in zoom-in-95 duration-300 overflow-y-auto max-h-[92vh]">

            {/* Header */}
            <div className="flex items-center justify-between p-8 pb-0">
              <div>
                <h3 className="text-2xl font-bold">Edit Profile</h3>
                <p className="text-xs text-muted-foreground mt-1">Update your personal information and password.</p>
              </div>
              <button onClick={() => setShowEditProfile(false)} className="p-2 hover:bg-muted rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="p-8 space-y-6">

              {/* Avatar picker */}
              <div className="flex justify-center">
                <input ref={editAvatarRef} type="file" accept="image/*" className="hidden" onChange={handleEditAvatarSelect} />
                <div
                  onClick={() => editAvatarRef.current?.click()}
                  className="relative w-24 h-24 rounded-3xl overflow-hidden cursor-pointer group"
                >
                  {editAvatarPreview || profile.avatar_url ? (
                    <img
                      src={editAvatarPreview || profile.avatar_url}
                      alt="avatar"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-primary/10 text-primary flex items-center justify-center text-2xl font-bold">
                      {getInitials(profile.full_name)}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-3xl">
                    <Camera size={20} className="text-white" />
                  </div>
                </div>
              </div>

              {/* Name */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">Full Name</label>
                <input
                  required
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  className="w-full px-4 py-3.5 bg-muted/50 border border-transparent rounded-2xl text-sm font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary/30 outline-none transition-all"
                />
              </div>

              {/* Email (read-only) */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">
                  Email Address <span className="normal-case text-muted-foreground/60">(read-only)</span>
                </label>
                <div className="flex items-center gap-3 px-4 py-3.5 bg-muted/20 border border-dashed border-border rounded-2xl">
                  <Mail size={15} className="text-muted-foreground shrink-0" />
                  <span className="text-sm text-muted-foreground font-medium">{profile.email}</span>
                </div>
              </div>

              {/* Phone */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">Phone Number</label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={e => setEditPhone(e.target.value)}
                  placeholder="+254 7XX XXX XXX"
                  className="w-full px-4 py-3.5 bg-muted/50 border border-transparent rounded-2xl text-sm font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary/30 outline-none transition-all"
                />
              </div>

              {/* Divider */}
              <div className="flex items-center gap-3 py-1">
                <div className="flex-1 h-px bg-border" />
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                  <Lock size={11} /> Change Password
                </div>
                <div className="flex-1 h-px bg-border" />
              </div>

              {/* New Password */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">
                  New Password <span className="normal-case text-muted-foreground/60">(leave blank to keep current)</span>
                </label>
                <div className="relative">
                  <KeyRound size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type={showNewPwd ? 'text' : 'password'}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Min. 8 characters"
                    className="w-full pl-11 pr-11 py-3.5 bg-muted/50 border border-transparent rounded-2xl text-sm font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary/30 outline-none transition-all"
                  />
                  <button type="button" onClick={() => setShowNewPwd(v => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                    {showNewPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              {newPassword && (
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">Confirm New Password</label>
                  <div className="relative">
                    <KeyRound size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type={showConfirmPwd ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className={cn(
                        'w-full pl-11 pr-11 py-3.5 bg-muted/50 border rounded-2xl text-sm font-medium focus:ring-2 outline-none transition-all',
                        confirmPassword && confirmPassword !== newPassword
                          ? 'border-destructive/40 focus:ring-destructive/20'
                          : 'border-transparent focus:ring-primary/20 focus:border-primary/30'
                      )}
                    />
                    <button type="button" onClick={() => setShowConfirmPwd(v => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                      {showConfirmPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {confirmPassword && confirmPassword !== newPassword && (
                    <p className="text-[11px] text-destructive font-medium pl-1">Passwords do not match</p>
                  )}
                </div>
              )}

              {/* Error / Success */}
              {profileError && (
                <div className="flex items-start gap-3 p-4 bg-destructive/5 border border-destructive/20 rounded-2xl">
                  <AlertTriangle size={15} className="text-destructive mt-0.5 shrink-0" />
                  <p className="text-xs font-medium text-destructive">{profileError}</p>
                </div>
              )}
              {profileSuccess && (
                <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl">
                  <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                  <p className="text-xs font-bold text-emerald-700">Profile updated successfully.</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditProfile(false)}
                  className="flex-1 py-3.5 rounded-2xl border border-border font-bold text-sm text-muted-foreground hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile || (!!newPassword && newPassword !== confirmPassword)}
                  className="flex-1 bg-primary text-white py-3.5 rounded-2xl font-bold text-sm shadow-lg shadow-primary/20 flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {savingProfile ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════ CREDENTIALS MODAL ══════════ */}
      {showCredentials && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-md rounded-3xl border border-border p-8 shadow-2xl animate-in zoom-in-95 duration-300">

            <div className="flex flex-col items-center text-center mb-8">
              <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-3xl flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/10">
                <CheckCircle2 size={32} />
              </div>
              <h3 className="text-2xl font-bold">Account Created</h3>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                Share the following credentials with <strong>{createdName}</strong>.
              </p>
            </div>

            <div className="space-y-4 mb-6">
              <CopyField label="Login Email" value={createdEmail} />
              <CopyField label="Temporary Password" value={createdPassword} masked />
            </div>

            <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-2xl mb-6">
              <AlertTriangle size={16} className="text-amber-600 mt-0.5 shrink-0" />
              <p className="text-xs text-amber-700 font-medium leading-relaxed">
                This password is shown only once and will not be retrievable. Ask the teacher to change it after their first login.
              </p>
            </div>

            <button
              onClick={() => setShowCredentials(false)}
              className="w-full bg-foreground text-background py-4 rounded-2xl font-bold hover:scale-[1.01] active:scale-[0.99] transition-all"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
