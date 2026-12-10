-- Fix RLS policies on courses, classes, enrollments, attendance, course_modules, and course_topics
-- Ensures both 'admin' and 'super_admin' roles can INSERT, UPDATE, and DELETE without silent 0-row blocks.
-- Safe & idempotent: re-runnable in Supabase SQL Editor.

ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_topics ENABLE ROW LEVEL SECURITY;

-- 1. public.courses
DROP POLICY IF EXISTS "Enable read access for all users" ON public.courses;
DROP POLICY IF EXISTS "Enable insert for admins only" ON public.courses;
DROP POLICY IF EXISTS "Enable update for admins only" ON public.courses;
DROP POLICY IF EXISTS "Enable delete for admins only" ON public.courses;
DROP POLICY IF EXISTS "Admins and super admins manage courses" ON public.courses;

CREATE POLICY "Enable read access for all users" ON public.courses
    FOR SELECT USING (true);

CREATE POLICY "Admins and super admins manage courses" ON public.courses
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin')
        )
    );

-- 2. public.classes
DROP POLICY IF EXISTS "Authenticated users view classes" ON public.classes;
DROP POLICY IF EXISTS "Admins manage classes" ON public.classes;

CREATE POLICY "Authenticated users view classes" ON public.classes
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Admins manage classes" ON public.classes
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin')
        )
    );

-- 3. public.enrollments
DROP POLICY IF EXISTS "Students view own enrollments" ON public.enrollments;
DROP POLICY IF EXISTS "Admins manage enrollments" ON public.enrollments;
DROP POLICY IF EXISTS "Teachers update progress" ON public.enrollments;

CREATE POLICY "Students view own enrollments" ON public.enrollments
    FOR SELECT USING (
        student_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin', 'teacher')
        )
    );

CREATE POLICY "Admins manage enrollments" ON public.enrollments
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin')
        )
    );

CREATE POLICY "Teachers update progress" ON public.enrollments
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
            AND role = 'teacher'
        )
    );

-- 4. public.attendance
DROP POLICY IF EXISTS "View attendance" ON public.attendance;
DROP POLICY IF EXISTS "Teachers/Admins take attendance" ON public.attendance;

CREATE POLICY "View attendance" ON public.attendance
    FOR SELECT USING (
        student_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin', 'teacher')
        )
    );

CREATE POLICY "Teachers/Admins take attendance" ON public.attendance
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin', 'teacher')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin', 'teacher')
        )
    );

-- 5. public.course_modules & public.course_topics
DROP POLICY IF EXISTS "Public read modules" ON public.course_modules;
DROP POLICY IF EXISTS "Public write modules" ON public.course_modules;
DROP POLICY IF EXISTS "Admins manage course modules" ON public.course_modules;

CREATE POLICY "Public read modules" ON public.course_modules
    FOR SELECT USING (true);

CREATE POLICY "Admins manage course modules" ON public.course_modules
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin', 'teacher')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin', 'teacher')
        )
    );

DROP POLICY IF EXISTS "Public read topics" ON public.course_topics;
DROP POLICY IF EXISTS "Public write topics" ON public.course_topics;
DROP POLICY IF EXISTS "Admins manage course topics" ON public.course_topics;

CREATE POLICY "Public read topics" ON public.course_topics
    FOR SELECT USING (true);

CREATE POLICY "Admins manage course topics" ON public.course_topics
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin', 'teacher')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
            AND role IN ('admin', 'super_admin', 'teacher')
        )
    );
