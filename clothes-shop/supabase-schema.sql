-- Profiles (synced with Supabase Auth users)
create table if not exists profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  name text,
  email text,
  created_at timestamptz default now()
);

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, email)
  values (new.id, new.raw_user_meta_data->>'name', new.email)
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Categories
create table if not exists categories (
  id bigint primary key generated always as identity,
  name text unique not null,
  label text not null,
  created_at timestamptz default now()
);

-- Products
create table if not exists products (
  id bigint primary key generated always as identity,
  name text not null,
  category text default '',
  type text default '',
  price decimal(10,2) not null default 0,
  sale_price decimal(10,2),
  material text,
  description text default '',
  images text[] default '{}',
  colors jsonb default '[]',
  sizes jsonb default '{}',
  featured boolean default false,
  is_new boolean default false,
  created_at timestamptz default now()
);

-- Orders
create table if not exists orders (
  id bigint primary key generated always as identity,
  customer_id uuid references auth.users(id),
  customer text not null,
  customer_email text,
  phone text,
  payment_method text default 'cod',
  delivery jsonb default '{}',
  items jsonb not null default '[]',
  total decimal(10,2) not null default 0,
  status text default 'pending',
  customer_confirmed boolean default false,
  date date default current_date,
  created_at timestamptz default now()
);

-- Store settings
create table if not exists store_settings (
  id int primary key default 1,
  location_text text default 'Zgharta, Lebanon',
  maps_url text default '',
  whatsapp_number text default '96171991366',
  instagram text default '',
  facebook text default '',
  tiktok text default ''
);

insert into store_settings (id) values (1) on conflict (id) do nothing;

-- Default categories
insert into categories (name, label) values
  ('dresses', 'Dresses'),
  ('tops', 'Tops'),
  ('bottoms', 'Bottoms'),
  ('accessories', 'Accessories')
on conflict (name) do nothing;

-- RLS policies (open — admin panel is password protected)
alter table products enable row level security;
alter table categories enable row level security;
alter table orders enable row level security;
alter table store_settings enable row level security;
alter table profiles enable row level security;

create policy "Public products" on products for all using (true) with check (true);
create policy "Public categories" on categories for all using (true) with check (true);
create policy "Public orders" on orders for all using (true) with check (true);
create policy "Public settings" on store_settings for all using (true) with check (true);
create policy "Public profiles" on profiles for all using (true) with check (true);
