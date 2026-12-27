-- Runs on every start. Everything here must be safe to run repeatedly.

create table if not exists settings (
  key text primary key,
  value jsonb not null
);

create table if not exists brands (
  id serial primary key,
  slug text unique not null,
  name text not null,
  tagline text not null default '',
  description text not null default '',
  accent text not null default 'gold',
  image_url text not null default '',
  features jsonb not null default '[]',
  sort int not null default 0,
  active boolean not null default true
);

create table if not exists locations (
  id serial primary key,
  slug text unique not null,
  name text not null,
  brand_id int references brands(id) on delete set null,
  area text not null default '',
  city text not null default 'Bengaluru',
  address text not null default '',
  pincode text not null default '',
  phone text not null default '',
  map_query text not null default '',
  description text not null default '',
  image_url text not null default '',
  seo_title text not null default '',
  seo_description text not null default '',
  sort int not null default 0,
  active boolean not null default true
);

create table if not exists plans (
  id serial primary key,
  slug text unique not null,
  name text not null,
  brand_id int references brands(id) on delete cascade,
  kind text not null,
  billing_unit text not null,
  price numeric(10,2) not null default 0,
  original_price numeric(10,2),
  description text not null default '',
  features jsonb not null default '[]',
  price_confirmed boolean not null default false,
  featured boolean not null default false,
  sort int not null default 0,
  active boolean not null default true
);

create table if not exists inventory (
  id serial primary key,
  location_id int not null references locations(id) on delete cascade,
  pool text not null,
  units int not null default 0,
  unique (location_id, pool)
);

create table if not exists offers (
  id serial primary key,
  slug text unique not null,
  title text not null,
  subtitle text not null default '',
  description text not null default '',
  badge text not null default '',
  code text not null default '',
  discount_type text not null default 'none',
  discount_value numeric(10,2) not null default 0,
  kind text not null default '',
  valid_from date,
  valid_to date,
  image_url text not null default '',
  show_banner boolean not null default false,
  sort int not null default 0,
  active boolean not null default true
);

create table if not exists bookings (
  id serial primary key,
  reference text unique not null,
  location_id int references locations(id) on delete set null,
  plan_id int references plans(id) on delete set null,
  plan_name text not null,
  kind text not null,
  pool text not null default '',
  billing_unit text not null,
  start_date date not null,
  end_date date not null,
  start_time text not null default '',
  end_time text not null default '',
  seats int not null default 1,
  quantity int not null default 1,
  name text not null,
  email text not null default '',
  phone text not null,
  company text not null default '',
  notes text not null default '',
  offer_code text not null default '',
  unit_price numeric(10,2) not null,
  discount numeric(10,2) not null default 0,
  tax numeric(10,2) not null default 0,
  amount numeric(10,2) not null,
  status text not null default 'pending',
  payment_status text not null default 'unpaid',
  payment_method text not null default '',
  admin_notes text not null default '',
  source text not null default 'website',
  visitor_id text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bookings_slot on bookings (location_id, pool, start_date, end_date);
create index if not exists bookings_created on bookings (created_at desc);

create table if not exists enquiries (
  id serial primary key,
  name text not null,
  email text not null default '',
  phone text not null,
  company text not null default '',
  seats int,
  interest text not null default '',
  location_id int references locations(id) on delete set null,
  message text not null default '',
  status text not null default 'new',
  admin_notes text not null default '',
  visitor_id text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists gallery (
  id serial primary key,
  image_url text not null,
  caption text not null default '',
  category text not null default 'workspace',
  location_id int references locations(id) on delete set null,
  sort int not null default 0,
  active boolean not null default true
);

create table if not exists testimonials (
  id serial primary key,
  name text not null,
  role text not null default '',
  quote text not null,
  image_url text not null default '',
  rating int not null default 5,
  sort int not null default 0,
  active boolean not null default true
);

create table if not exists faqs (
  id serial primary key,
  question text not null,
  answer text not null,
  sort int not null default 0,
  active boolean not null default true
);

create table if not exists amenities (
  id serial primary key,
  name text not null,
  icon text not null default 'check',
  description text not null default '',
  sort int not null default 0,
  active boolean not null default true
);

create table if not exists clients (
  id serial primary key,
  name text not null,
  logo_url text not null default '',
  sort int not null default 0,
  active boolean not null default true
);

create table if not exists posts (
  id serial primary key,
  slug text unique not null,
  title text not null,
  excerpt text not null default '',
  content text not null default '',
  cover_url text not null default '',
  tags jsonb not null default '[]',
  seo_title text not null default '',
  seo_description text not null default '',
  status text not null default 'draft',
  source text not null default 'manual',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists pages (
  id serial primary key,
  slug text unique not null,
  type text not null default 'solution',
  title text not null,
  headline text not null default '',
  summary text not null default '',
  body text not null default '',
  image_url text not null default '',
  plan_kinds jsonb not null default '[]',
  seo_title text not null default '',
  seo_description text not null default '',
  sort int not null default 0,
  active boolean not null default true
);

create table if not exists blog_topics (
  id serial primary key,
  topic text not null,
  notes text not null default '',
  used boolean not null default false,
  sort int not null default 0
);

create table if not exists admins (
  id serial primary key,
  email text unique not null,
  name text not null default '',
  password_hash text not null,
  role text not null default 'staff',
  token_version int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists media (
  id serial primary key,
  url text not null,
  path text not null,
  filename text not null default '',
  size int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists visitors (
  id text primary key,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  referrer text not null default '',
  utm_source text not null default '',
  utm_campaign text not null default '',
  device text not null default '',
  browser text not null default '',
  os text not null default '',
  country text not null default '',
  city text not null default '',
  current_path text not null default '/',
  pageviews int not null default 0
);
create index if not exists visitors_seen on visitors (last_seen desc);

create table if not exists events (
  id bigserial primary key,
  visitor_id text not null,
  session_id text not null default '',
  type text not null,
  path text not null default '',
  label text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists events_time on events (created_at desc);
create index if not exists events_visitor on events (visitor_id, created_at desc);

create table if not exists migrations (
  id text primary key,
  applied_at timestamptz not null default now()
);

-- Supabase exposes the public schema through its REST API. Row level security with
-- no policies blocks that route; this server connects as the table owner and is unaffected.
alter table settings enable row level security;
alter table brands enable row level security;
alter table locations enable row level security;
alter table plans enable row level security;
alter table inventory enable row level security;
alter table offers enable row level security;
alter table bookings enable row level security;
alter table enquiries enable row level security;
alter table gallery enable row level security;
alter table testimonials enable row level security;
alter table faqs enable row level security;
alter table amenities enable row level security;
alter table clients enable row level security;
alter table posts enable row level security;
alter table blog_topics enable row level security;
alter table pages enable row level security;
alter table admins enable row level security;
alter table media enable row level security;
alter table visitors enable row level security;
alter table events enable row level security;
alter table migrations enable row level security;
