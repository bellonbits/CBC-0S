-- Migration: Add teacher management columns + fix registration RLS
-- Run this in your Supabase SQL Editor (Dashboard → SQL Editor → New Query)

-- 0. Fix missing INSERT policy that blocks self-registration
--    (The base schema enables RLS on profiles but has no INSERT policy)
DROP POLICY IF EXISTS "Users can create their own profile" ON profiles;
CREATE POLICY "Users can create their own profile" ON profiles
  FOR INSERT WITH CHECK (id = auth.uid());

-- Allow authenticated users to create a new school during registration
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can create a school" ON schools;
CREATE POLICY "Authenticated users can create a school" ON schools
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- 1. Add new columns to profiles
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS email       TEXT,
  ADD COLUMN IF NOT EXISTS avatar_url  TEXT,
  ADD COLUMN IF NOT EXISTS status      TEXT DEFAULT 'active'
    CHECK (status IN ('active', 'inactive'));

-- 2. Add logo to schools
ALTER TABLE schools
  ADD COLUMN IF NOT EXISTS logo_url TEXT;

-- 3. Seed email from auth.users into existing profiles (one-time backfill)
UPDATE profiles p
SET email = u.email
FROM auth.users u
WHERE p.id = u.id AND p.email IS NULL;

-- 4. RLS: Admins can read all profiles in their school
DROP POLICY IF EXISTS "Admins can view school profiles" ON profiles;
CREATE POLICY "Admins can view school profiles" ON profiles
  FOR SELECT USING (
    school_id = (
      SELECT school_id FROM profiles WHERE id = auth.uid() AND role = 'admin'
    )
    OR id = auth.uid()
  );

-- 5. RLS: Admins can update profiles in their school
DROP POLICY IF EXISTS "Admins can update school profiles" ON profiles;
CREATE POLICY "Admins can update school profiles" ON profiles
  FOR UPDATE USING (
    school_id = (
      SELECT school_id FROM profiles WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- 6. RLS: Admins can insert new profiles in their school
DROP POLICY IF EXISTS "Admins can insert school profiles" ON profiles;
CREATE POLICY "Admins can insert school profiles" ON profiles
  FOR INSERT WITH CHECK (
    school_id = (
      SELECT school_id FROM profiles WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- 7. RLS: Admins can update their own school record
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can update their school" ON schools;
CREATE POLICY "Admins can update their school" ON schools
  FOR ALL USING (
    id = (SELECT school_id FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- 8. Create avatars storage bucket (run separately if needed)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true)
-- ON CONFLICT (id) DO NOTHING;
