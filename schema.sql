-- CBC-OS Database Schema
-- Optimized for Kenya's Competency-Based Curriculum

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. SCHOOLS
CREATE TABLE schools (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    code TEXT UNIQUE, -- Ministry code
    county TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. PROFILES (Teachers, Admins, Parents)
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    school_id UUID REFERENCES schools(id),
    full_name TEXT NOT NULL,
    role TEXT CHECK (role IN ('teacher', 'student', 'parent', 'admin')) NOT NULL,
    phone_number TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. CLASSES
CREATE TABLE classes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    school_id UUID REFERENCES schools(id) ON DELETE CASCADE,
    teacher_id UUID REFERENCES profiles(id),
    name TEXT NOT NULL, -- e.g. "Grade 4 East"
    grade_level INTEGER NOT NULL, -- 1-9
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. STUDENTS
CREATE TABLE students (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    class_id UUID REFERENCES classes(id) ON DELETE SET NULL,
    parent_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    full_name TEXT NOT NULL,
    admission_number TEXT UNIQUE,
    gender TEXT CHECK (gender IN ('M', 'F')),
    date_of_birth DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. SUBJECTS (Learning Areas)
CREATE TABLE subjects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE, -- e.g. "Mathematics", "Science & Technology"
    description TEXT
);

-- 6. COMPETENCIES
CREATE TABLE competencies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE,
    grade_level INTEGER NOT NULL,
    description TEXT NOT NULL,
    code TEXT, -- e.g. "MATH.G4.1"
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. LESSONS
CREATE TABLE lessons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    teacher_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES subjects(id) NOT NULL,
    topic TEXT NOT NULL,
    sub_topic TEXT,
    learning_outcomes JSONB, -- Array of strings
    activities JSONB, -- Array of objects {step, description}
    rubric JSONB, -- {exceeding, meeting, approaching, below}
    planned_date DATE,
    status TEXT DEFAULT 'planned' CHECK (status IN ('planned', 'completed', 'cancelled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. ASSESSMENTS
CREATE TABLE assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lesson_id UUID REFERENCES lessons(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    assessment_type TEXT CHECK (assessment_type IN ('formative', 'summative')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. ASSESSMENT SCORES
CREATE TABLE assessment_scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    assessment_id UUID REFERENCES assessments(id) ON DELETE CASCADE,
    student_id UUID REFERENCES students(id) ON DELETE CASCADE,
    score INTEGER CHECK (score BETWEEN 1 AND 4), -- 1: Below, 2: Approaching, 3: Meeting, 4: Exceeding
    feedback TEXT,
    teacher_id UUID REFERENCES profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(assessment_id, student_id)
);

-- 10. SYNC QUEUE (Metadata for conflict resolution)
CREATE TABLE sync_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID REFERENCES profiles(id),
    action TEXT,
    table_name TEXT,
    record_id UUID,
    synced_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS POLICIES (Example)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own profile" ON profiles FOR SELECT USING (auth.uid() = id);

ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Teachers can manage their own lessons" ON lessons 
    FOR ALL USING (teacher_id = auth.uid());

-- Initial Data
INSERT INTO subjects (name) VALUES 
('Mathematics'), 
('English'), 
('Kiswahili'), 
('Science & Technology'), 
('Social Studies'), 
('CRE/IRE/HRE'), 
('Creative Arts'), 
('Health Education');
