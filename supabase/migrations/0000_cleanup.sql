-- ============================================================
-- TRBlink — 0000_cleanup.sql
-- تنظيف أي كائنات متبقية من محاولات سابقة في نفس المشروع
-- Run FIRST in the Supabase SQL Editor.
-- ============================================================

begin;

create extension if not exists pgcrypto;
create extension if not exists "uuid-ossp";

-- إزالة كل الجداول (حذف متسلسل يزيل السياسات تلقائياً) لبدء نظيف
drop table if exists public.audit_logs cascade;
drop table if exists public.application_documents cascade;
drop table if exists public.internship_programs cascade;
drop table if exists public.applications cascade;
drop table if exists public.saved_opportunities cascade;
drop table if exists public.opportunity_requirements cascade;
drop table if exists public.opportunities cascade;
drop table if exists public.offers cascade;
drop table if exists public.workshop_registrations cascade;
drop table if exists public.evaluations cascade;
drop table if exists public.workshops cascade;
drop table if exists public.notifications cascade;
drop table if exists public.certificates cascade;
drop table if exists public.payments cascade;
drop table if exists public.platform_settings cascade;
drop table if exists public.teachers cascade;
drop table if exists public.students cascade;
drop table if exists public.companies cascade;
drop table if exists public.profiles cascade;

-- إزالة المحفزات المحتملة من المحاولات السابقة على auth.users
drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists handle_new_user on auth.users;
drop trigger if exists on_auth_user_insert on auth.users;
drop trigger if exists profiles_created on auth.users;

-- حذف مستخدمي البذرة التجريبية لضمان إعادة تشغيل نظيفة (cascade يحذف المعرّفات والملفات)
delete from auth.users
where email like '%@trblink.dz'
   or email in ('contact@creativedz.dz','hello@studionorth.dz','info@digitalcom.dz','jobs@dzmediahub.dz');

-- إزالة الدوال المحتملة
drop function if exists public.handle_new_user();
drop function if exists public.profiles_created();
drop function if exists public.get_user_id();
drop function if exists public.get_user_role();

drop table if exists public.roles cascade;
drop table if exists public.academic_levels cascade;
drop table if exists public.universities cascade;
drop table if exists public.faculties cascade;
drop table if exists public.specializations cascade;

commit;