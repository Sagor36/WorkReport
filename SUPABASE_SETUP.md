# Supabase Setup Instructions

Please follow these steps to set up your Supabase project for the WorkReport app.

## 1. SQL Editor
Go to the **SQL Editor** in your Supabase dashboard and run the following code to create the necessary tables and security policies:

```sql
-- Create profiles table
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  email text unique not null,
  display_name text,
  role text check (role in ('admin', 'member')) default 'member',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create submissions table
create table submissions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  user_name text,
  insta_count integer default 0,
  insta_screenshots text[] default '{}',
  email_count integer default 0,
  email_screenshots text[] default '{}',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Set up Row Level Security (RLS)
alter table profiles enable row level security;
alter table submissions enable row level security;

-- Profiles policies
create policy "Public profiles are viewable by everyone." on profiles
  for select using (true);

create policy "Users can insert their own profile." on profiles
  for insert with check (auth.uid() = id);

create policy "Users can update own profile." on profiles
  for update using (auth.uid() = id);

-- Submissions policies
create policy "Submissions are viewable by owner or admin." on submissions
  for select using (
    auth.uid() = user_id or 
    exists (
      select 1 from profiles 
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Users can insert their own submissions." on submissions
  for insert with check (auth.uid() = user_id);
```

## 2. Storage
1. Go to **Storage** in your Supabase dashboard.
2. Create a new bucket named `submissions`.
3. Set the bucket to **Public** (or configure policies below).
4. Add the following **Storage Policies** for the `submissions` bucket:
   - **Insert**: Allow authenticated users to upload files.
     - Policy: `(role() = 'authenticated')`
   - **Select**: Allow everyone to view files.
     - Policy: `true` (or `(role() = 'authenticated')` if you want it private).

## 3. Environment Variables
I have already added the variables to your `.env.example`. Make sure to set them in the **Secrets** panel in AI Studio:
- `VITE_SUPABASE_URL`: `https://mqizsuxxxcpczxsbiame.supabase.co`
- `VITE_SUPABASE_ANON_KEY`: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` (your full anon key)
