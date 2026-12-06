-- ALTURA · esquema Supabase (PostgreSQL) con RLS
create type op_t as enum ('sale','rent','temp');
create type status_t as enum ('draft','pending','approved','rejected');
create type role_t as enum ('user','agent','admin');

create table profiles (id uuid primary key references auth.users on delete cascade, name text not null, phone text, bio text, photo text, role role_t not null default 'user', created_at timestamptz default now());
create table properties (
  id uuid primary key default gen_random_uuid(), agent_id uuid not null references profiles(id) on delete cascade,
  title text not null check (char_length(title) >= 5), description text, op op_t not null, type text not null,
  price numeric not null check (price > 0), city text not null, hood text, lat double precision, lng double precision,
  beds int default 0, baths int default 1, area numeric not null check (area > 0), age int default 0,
  amenities text[] default '{}', status status_t not null default 'pending', featured boolean default false, views int default 0, created_at timestamptz default now());
create table property_images (id uuid primary key default gen_random_uuid(), property_id uuid references properties(id) on delete cascade, url text not null, position int default 0);
create table favorites (user_id uuid references profiles(id) on delete cascade, property_id uuid references properties(id) on delete cascade, primary key (user_id, property_id));
create table inquiries (id uuid primary key default gen_random_uuid(), property_id uuid references properties(id) on delete cascade, user_id uuid references profiles(id), name text not null, email text not null, message text not null, status text default 'new' check (status in ('new','contacted','closed')), created_at timestamptz default now());
create table saved_searches (id uuid primary key default gen_random_uuid(), user_id uuid references profiles(id) on delete cascade, name text, filters jsonb not null, alert boolean default true, created_at timestamptz default now());
create table activity_log (id bigserial primary key, user_id uuid references profiles(id), text text, created_at timestamptz default now());
create index on properties (status, op, city); create index on properties (agent_id);

create or replace function is_admin() returns boolean language sql security definer as $$ select exists(select 1 from profiles where id = auth.uid() and role = 'admin') $$;
create or replace function handle_new_user() returns trigger language plpgsql security definer as $$ begin insert into profiles(id,name) values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1))); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

alter table profiles enable row level security; alter table properties enable row level security; alter table property_images enable row level security;
alter table favorites enable row level security; alter table inquiries enable row level security; alter table saved_searches enable row level security; alter table activity_log enable row level security;

create policy "perfiles visibles" on profiles for select using (true);
create policy "editar perfil propio" on profiles for update using (id = auth.uid() or is_admin()) with check (is_admin() or role = (select role from profiles where id = auth.uid()));
create policy "ver publicadas, propias o admin" on properties for select using (status = 'approved' or agent_id = auth.uid() or is_admin());
create policy "agente crea (pendiente)" on properties for insert with check (agent_id = auth.uid() and status = 'pending' and exists(select 1 from profiles where id = auth.uid() and role in ('agent','admin')));
create policy "agente edita propias / admin todo" on properties for update using (agent_id = auth.uid() or is_admin());
create policy "agente borra propias / admin todo" on properties for delete using (agent_id = auth.uid() or is_admin());
create policy "imagenes visibles" on property_images for select using (true);
create policy "imagenes del dueño" on property_images for all using (exists(select 1 from properties p where p.id = property_id and (p.agent_id = auth.uid() or is_admin())));
create policy "favoritos propios" on favorites for all using (user_id = auth.uid());
create policy "cualquiera consulta" on inquiries for insert with check (true);
create policy "ver consultas propias o del agente" on inquiries for select using (user_id = auth.uid() or is_admin() or exists(select 1 from properties p where p.id = property_id and p.agent_id = auth.uid()));
create policy "agente actualiza estado" on inquiries for update using (is_admin() or exists(select 1 from properties p where p.id = property_id and p.agent_id = auth.uid()));
create policy "busquedas propias" on saved_searches for all using (user_id = auth.uid());
create policy "log propio o admin" on activity_log for select using (user_id = auth.uid() or is_admin());
create policy "log insertar propio" on activity_log for insert with check (user_id = auth.uid());

-- Imágenes: crear bucket público "property-images" en Storage (lectura pública, escritura solo autenticados).
