begin;
create schema civic;
revoke all on schema civic from public, anon, authenticated;
create table civic.issues (
 id uuid primary key default gen_random_uuid(), author uuid not null references auth.users,
 request_id uuid not null, assessment jsonb not null, location jsonb not null,
 status text not null default 'Reported', created timestamptz not null default now(),
 updated timestamptz not null default now(), unique(author,request_id)
);
create index issues_created on civic.issues(created desc,id desc);
create table civic.evidence (
 id uuid primary key default gen_random_uuid(), issue uuid not null references civic.issues,
 author uuid not null references auth.users, kind text not null check(kind in ('Original','Supporting','Resolution')),
 path text not null unique, captured timestamptz not null, created timestamptz not null default now()
);
create table civic.confirmations(issue uuid references civic.issues, citizen uuid references auth.users, primary key(issue,citizen));
create table civic.subscriptions(issue uuid references civic.issues, citizen uuid references auth.users, primary key(issue,citizen));
create table civic.complaints(id uuid primary key default gen_random_uuid(), issue uuid not null references civic.issues, author uuid not null references auth.users, language text not null, body text not null, reference text, ack text, created timestamptz not null default now());
create table civic.reviews(id uuid primary key default gen_random_uuid(), issue uuid not null references civic.issues, author uuid not null references auth.users, assessment jsonb not null, path text not null, created timestamptz not null default now());
create table civic.events(id uuid primary key default gen_random_uuid(),issue uuid not null references civic.issues, label text not null,created timestamptz not null default now());
create index events_issue on civic.events(issue,created desc);
create index evidence_issue on civic.evidence(issue,created,id);
create table civic.notifications(id uuid primary key default gen_random_uuid(),event uuid not null references civic.events,citizen uuid not null references auth.users, unique(event,citizen));
create index notifications_citizen on civic.notifications(citizen);
create table civic.devices(token text primary key,citizen uuid not null references auth.users);
create table civic.flags(issue uuid references civic.issues,citizen uuid references auth.users, reason text not null, primary key(issue,citizen));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('civic-evidence','civic-evidence',false,5242880,array['image/jpeg']);
create policy civic_upload on storage.objects for insert to authenticated with check
(bucket_id='civic-evidence' and (storage.foldername(name))[1]=auth.uid()::text and name ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}\.jpg$');
commit;

begin;
create table civic.ai_usage(citizen uuid references auth.users, hour timestamptz, calls integer not null, primary key(citizen,hour));
create table civic.push_jobs(id uuid primary key default gen_random_uuid(), notification uuid references civic.notifications on delete cascade, token text not null, attempts int not null default 0, available timestamptz not null default now(), unique(notification,token));
create function civic.queue_push() returns trigger language plpgsql as $$
begin
 insert into civic.push_jobs(notification,token) select new.id,token from civic.devices where citizen=new.citizen;
 return new;
end $$;
create trigger queue_push after insert on civic.notifications for each row execute function civic.queue_push();
create table civic.reminders(issue uuid references civic.issues, week date, primary key(issue,week));
commit;
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('civic-acknowledgements','civic-acknowledgements',false,5242880,array['application/pdf','image/jpeg']);
create policy civic_ack_upload on storage.objects for insert to authenticated with check
(bucket_id='civic-acknowledgements' and (storage.foldername(name))[1]=auth.uid()::text and name ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}\.(jpg|pdf)$');
commit;
create index issue_latitudes on civic.issues (((location->>'latitude')::double precision));
create index issue_longitudes on civic.issues (((location->>'longitude')::double precision));
create index complaint_owners on civic.complaints(author,issue);
