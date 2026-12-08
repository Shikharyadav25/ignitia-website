create table editions (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  tagline text,
  starts_at timestamptz,
  ends_at timestamptz,
  venue_name text,
  is_current boolean not null default false,
  is_published boolean not null default false
);
create unique index editions_current on editions(is_current) where is_current;
create table events (
  id bigint generated always as identity primary key,
  edition_id bigint not null references editions(id),
  slug text not null,
  title text not null,
  category text not null check (category in ('TECHNICAL','CULTURAL','LITERARY','SPORTS','WORKSHOP')),
  summary text not null,
  description text not null,
  rules text[] not null default '{}',
  venue text,
  starts_at timestamptz,
  ends_at timestamptz,
  fee_paise bigint not null check (fee_paise >= 0),
  registration_status text not null check (registration_status in ('OPEN','CLOSED','COMING_SOON')),
  featured boolean not null default false,
  contact_note text,
  unique (edition_id, slug)
);
create index events_schedule on events(edition_id, starts_at);
create index events_category on events(edition_id, category);
create table gallery_assets (
  id bigint generated always as identity primary key,
  edition_id bigint not null references editions(id),
  src text not null,
  thumb_src text not null,
  alt text not null,
  caption text,
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  display_order integer not null default 0
);
create index gallery_order on gallery_assets(edition_id, display_order);
create table registrations (
  id uuid primary key,
  event_id bigint not null references events(id),
  token char(43) not null unique,
  idempotency_key text not null unique,
  request_hash text not null,
  full_name text not null,
  email text not null,
  phone text not null,
  college text not null,
  study_year integer not null check (study_year between 1 and 4),
  roll_no text,
  expected_amount_paise bigint not null check (expected_amount_paise >= 0),
  currency char(3) not null default 'INR' check (currency = 'INR'),
  status text not null default 'PENDING_PAYMENT' check (status in ('PENDING_PAYMENT','CONFIRMED')),
  confirmation_ref text unique,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);
create unique index registration_event_email on registrations(event_id, lower(email))
  where status in ('PENDING_PAYMENT','CONFIRMED');
create table payment_attempts (
  id bigint generated always as identity primary key,
  registration_id uuid not null references registrations(id),
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  status text not null check (status in ('CREATING','CREATED','PAID','FAILED','DUPLICATE_PAID')),
  amount_paise bigint not null check (amount_paise > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index payment_attempt_active on payment_attempts(registration_id)
  where status in ('CREATING','CREATED');
create table processed_webhooks (
  event_id text primary key,
  processed_at timestamptz not null default now()
);
insert into editions(slug,name,is_current,is_published) values ('ignitia','Ignitia',true,true);
