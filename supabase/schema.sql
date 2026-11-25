-- =====================================================
-- TTSTUDIO MINI APP
-- DATABASE SCHEMA V1
-- =====================================================

create extension if not exists pgcrypto;

-- 1. ENUMS
do $$ begin
  create type public.user_role as enum (
    'customer', 'companion', 'admin'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.booking_status as enum (
    'pending',
    'matching',
    'waiting_customer',
    'confirmed',
    'in_progress',
    'completed',
    'cancelled'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.application_status as enum (
    'applied', 'selected', 'rejected', 'withdrawn'
  );
exception when duplicate_object then null;
end $$;

-- 2. USER PROFILES
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  telegram_id text not null unique,
  telegram_username text,
  display_name text not null,
  role public.user_role not null default 'customer',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. COMPANIONS
create table if not exists public.companions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id),
  display_name text not null,
  introduction text,
  gender text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'suspended')),
  is_available boolean not null default false,
  voice_url text,
  video_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. COMPANION MEDIA
create table if not exists public.companion_media (
  id uuid primary key default gen_random_uuid(),
  companion_id uuid not null references public.companions(id) on delete cascade,
  media_type text not null
    check (media_type in ('image', 'video', 'voice')),
  media_url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 5. SERVICES
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  name text not null,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(category, name)
);

-- 6. SERVICE PRICES
create table if not exists public.service_prices (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  duration_minutes integer not null
    check (duration_minutes in (30, 60, 120)),
  price numeric(10,2) not null check (price >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(service_id, duration_minutes)
);

-- 7. ADD-ONS
create table if not exists public.addons (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  price numeric(10,2) not null default 0
    check (price >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 8. BOOKINGS
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  order_number text unique,
  customer_id uuid not null references public.profiles(id),
  customer_name text not null,
  contact_method text,
  contact_value text,
  requested_companion_id uuid references public.companions(id),
  companion_gender_preference text not null default 'any',
  game_name text,
  game_mode text,
  virtual_partner_type text,
  virtual_partner_duration text,
  buyout boolean,
  start_time timestamptz not null,
  end_time timestamptz,
  night_charge numeric(10,2) not null default 0
    check (night_charge >= 0),
  subtotal numeric(10,2) not null default 0
    check (subtotal >= 0),
  total_amount numeric(10,2) not null default 0
    check (total_amount >= 0),
  notes text,
  status public.booking_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    end_time is null or end_time > start_time
  )
);

-- 9. BOOKING ITEMS
create table if not exists public.booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  service_name text not null,
  duration_minutes integer not null
    check (duration_minutes in (30, 60, 120)),
  quantity integer not null default 1
    check (quantity > 0),
  unit_price numeric(10,2) not null
    check (unit_price >= 0),
  subtotal numeric(10,2) not null
    check (subtotal >= 0),
  created_at timestamptz not null default now()
);

-- 10. BOOKING ADD-ONS
create table if not exists public.booking_addons (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  addon_id uuid references public.addons(id) on delete set null,
  addon_name text not null,
  price numeric(10,2) not null check (price >= 0),
  created_at timestamptz not null default now()
);

-- 11. ORDER APPLICATIONS
create table if not exists public.order_applications (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  companion_id uuid not null references public.companions(id),
  status public.application_status not null default 'applied',
  message text,
  applied_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(booking_id, companion_id)
);

-- 12. ORDER ASSIGNMENTS
create table if not exists public.order_assignments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  companion_id uuid not null references public.companions(id),
  assigned_by uuid references public.profiles(id),
  assignment_status text not null default 'offered'
    check (assignment_status in (
      'offered', 'accepted', 'rejected',
      'cancelled', 'completed'
    )),
  rejection_reason text,
  is_active boolean not null default true,
  assigned_at timestamptz not null default now(),
  responded_at timestamptz
);

-- 13. NOTIFICATIONS
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete cascade,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 14. TESTIMONIALS
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  content text not null,
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 15. ANNOUNCEMENTS
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  is_active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    ends_at is null or starts_at is null
    or ends_at > starts_at
  )
);

-- 16. ORDER NUMBER GENERATOR
create or replace function public.generate_order_number()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.order_number is null then
    new.order_number :=
      'TT' ||
      to_char(now() at time zone 'Asia/Kuala_Lumpur', 'YYMMDD') ||
      '-' ||
      upper(substr(
        replace(gen_random_uuid()::text, '-', ''),
        1, 6
      ));
  end if;

  return new;
end;
$$;

drop trigger if exists trg_booking_order_number
on public.bookings;

create trigger trg_booking_order_number
before insert on public.bookings
for each row
execute function public.generate_order_number();

-- 17. UPDATED AT FUNCTION
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 18. UPDATED AT TRIGGERS
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles',
    'companions',
    'services',
    'service_prices',
    'bookings',
    'order_applications',
    'announcements'
  ]
  loop
    execute format(
      'drop trigger if exists trg_updated_at on public.%I',
      t
    );

    execute format(
      'create trigger trg_updated_at
       before update on public.%I
       for each row
       execute function public.set_updated_at()',
      t
    );
  end loop;
end;
$$;

-- 19. INDEXES
create index if not exists idx_profiles_telegram
on public.profiles(telegram_id);

create index if not exists idx_companions_user
on public.companions(user_id);

create index if not exists idx_companions_status
on public.companions(status, is_available);

create index if not exists idx_services_category
on public.services(category, is_active, sort_order);

create index if not exists idx_prices_service
on public.service_prices(service_id, is_active);

create index if not exists idx_bookings_customer
on public.bookings(customer_id, created_at desc);

create index if not exists idx_bookings_status
on public.bookings(status, created_at desc);

create index if not exists idx_bookings_start_time
on public.bookings(start_time);

create index if not exists idx_booking_items_booking
on public.booking_items(booking_id);

create index if not exists idx_applications_booking
on public.order_applications(booking_id, status);

create index if not exists idx_applications_companion
on public.order_applications(companion_id, status);

create index if not exists idx_assignments_booking
on public.order_assignments(booking_id, is_active);

create index if not exists idx_assignments_companion
on public.order_assignments(companion_id, assignment_status);

create index if not exists idx_notifications_user
on public.notifications(user_id, is_read, created_at desc);

-- Only one active assignment per booking
create unique index if not exists
idx_one_active_assignment_per_booking
on public.order_assignments(booking_id)
where is_active = true;

-- 20. ENABLE ROW LEVEL SECURITY
alter table public.profiles enable row level security;
alter table public.companions enable row level security;
alter table public.companion_media enable row level security;
alter table public.services enable row level security;
alter table public.service_prices enable row level security;
alter table public.addons enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_items enable row level security;
alter table public.booking_addons enable row level security;
alter table public.order_applications enable row level security;
alter table public.order_assignments enable row level security;
alter table public.notifications enable row level security;
alter table public.testimonials enable row level security;
alter table public.announcements enable row level security;

-- 21. PUBLIC CATALOGUE READ POLICIES
drop policy if exists "public_read_active_services"
on public.services;

create policy "public_read_active_services"
on public.services for select
to anon, authenticated
using (is_active = true);

drop policy if exists "public_read_active_prices"
on public.service_prices;

create policy "public_read_active_prices"
on public.service_prices for select
to anon, authenticated
using (
  is_active = true
  and exists (
    select 1
    from public.services s
    where s.id = service_id
      and s.is_active = true
  )
);

drop policy if exists "public_read_active_addons"
on public.addons;

create policy "public_read_active_addons"
on public.addons for select
to anon, authenticated
using (is_active = true);

drop policy if exists "public_read_approved_companions"
on public.companions;

create policy "public_read_approved_companions"
on public.companions for select
to anon, authenticated
using (status = 'approved');

drop policy if exists "public_read_approved_media"
on public.companion_media;

create policy "public_read_approved_media"
on public.companion_media for select
to anon, authenticated
using (
  exists (
    select 1
    from public.companions c
    where c.id = companion_id
      and c.status = 'approved'
  )
);

drop policy if exists "public_read_active_testimonials"
on public.testimonials;

create policy "public_read_active_testimonials"
on public.testimonials for select
to anon, authenticated
using (is_active = true);

drop policy if exists "public_read_active_announcements"
on public.announcements;

create policy "public_read_active_announcements"
on public.announcements for select
to anon, authenticated
using (
  is_active = true
  and (starts_at is null or starts_at <= now())
  and (ends_at is null or ends_at > now())
);

-- 22. NO PUBLIC WRITE POLICIES
-- All booking creation, price calculation,
-- application, selection, assignment and admin actions
-- must go through the verified backend.
--
-- Telegram identity is verified by Cloudflare Worker.
-- Worker uses server-side credentials only.
-- Never expose service_role key or Bot Token in frontend.

-- END OF TTSTUDIO DATABASE SCHEMA V1
