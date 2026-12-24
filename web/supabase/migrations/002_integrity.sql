begin;
alter table civic.evidence add column provenance jsonb not null default '{}';
alter table civic.issues add column moderation text not null default 'visible'
  check (moderation in ('visible','hidden','removed'));
create view civic.visible_issues as select * from civic.issues where moderation='visible';
create table civic.review_votes (
 review uuid references civic.reviews, stage text not null, citizen uuid references auth.users,
 decision text not null check(decision in ('verify','dispute','reopen')),
 primary key(review,stage,citizen)
);
create table civic.write_usage (
 citizen uuid references auth.users, operation text, hour timestamptz, calls integer not null,
 primary key(citizen,operation,hour)
);
create index complaints_issue on civic.complaints(issue);
create index reviews_issue_created on civic.reviews(issue,created desc);
create index evidence_author on civic.evidence(author);
update civic.issues set moderation='hidden' where id in
 (select issue from civic.flags group by issue having count(*)>=3);
commit;
