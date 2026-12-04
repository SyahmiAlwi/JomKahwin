-- 013: Event details shown on the redesigned Majlis cards (time, venue, guests invited, budget).
-- Safe to re-run.
alter table public.events add column if not exists time   text;
alter table public.events add column if not exists venue  text;
alter table public.events add column if not exists guests integer;
alter table public.events add column if not exists budget numeric;

-- Checklist: person in charge (P = bride, L = groom, B = both, K = family) and due date.
alter table public.checklist_tasks add column if not exists pic text not null default '';
alter table public.checklist_tasks add column if not exists due date;

-- Vendors: date the balance is due.
alter table public.wedding_vendors add column if not exists due date;
