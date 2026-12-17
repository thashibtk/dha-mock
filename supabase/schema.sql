-- DHA Lab Technician (LAB5601) Mock Test Schema
-- Run this in the Supabase SQL Editor.

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  full_name text,
  role text not null default 'student' check (role in ('student','admin'))
);

create table settings (
  id int primary key default 1 check (id = 1),
  pass_percent int not null default 50 check (pass_percent between 1 and 100)
);
insert into settings default values;

create table questions (
  id bigint generated always as identity primary key,
  topic text not null,
  stem text not null,
  options text[] not null check (array_length(options,1) = 4),
  correct smallint not null check (correct between 1 and 4),
  explanation text,
  active boolean not null default true
);

create table attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  score int
);
create unique index one_open_attempt on attempts (user_id) where submitted_at is null;

create table attempt_questions (
  attempt_id uuid references attempts on delete cascade,
  question_id bigint references questions,
  position int not null,
  option_order int[] not null,
  selected smallint check (selected between 1 and 4),
  marked boolean not null default false,
  primary key (attempt_id, position)
);

alter table profiles enable row level security;
alter table settings enable row level security;
alter table questions enable row level security;
alter table attempts enable row level security;
alter table attempt_questions enable row level security;

create policy "own profile" on profiles for select using (id = auth.uid());
create policy "read settings" on settings for select to authenticated using (true);
create policy "own attempts" on attempts for select using (user_id = auth.uid());

create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email) values (new.id, new.email);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function handle_new_user();

create function shuffle4() returns int[] language sql volatile as
$$ select array_agg(g order by random()) from generate_series(1,4) g $$;

create function score_of(p_attempt uuid) returns int
language sql security definer set search_path = public as $$
  select count(*)::int from attempt_questions aq
  join questions q on q.id = aq.question_id
  where aq.attempt_id = p_attempt and aq.selected = q.correct
$$;

create function finalize_expired() returns void
language sql security definer set search_path = public as $$
  update attempts set submitted_at = expires_at, score = score_of(id)
  where submitted_at is null and expires_at < now()
$$;

create function start_exam() returns uuid
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_id uuid;
begin
  if v_uid is null then raise exception 'Not signed in'; end if;
  perform pg_advisory_xact_lock(hashtext(v_uid::text));
  perform finalize_expired();

  select id into v_id from attempts where user_id = v_uid and submitted_at is null;
  if v_id is not null then return v_id; end if;

  if (select count(*) from questions where active) < 150 then
    raise exception 'Add at least 150 active questions';
  end if;

  insert into attempts (user_id, expires_at)
  values (v_uid, now() + interval '180 minutes') returning id into v_id;

  insert into attempt_questions (attempt_id, question_id, position, option_order)
  select v_id, p.id, row_number() over (order by random()), shuffle4()
  from (
    select q.id from questions q
    left join (
      select aq.question_id, count(*) as seen, max(a.started_at) as last_seen
      from attempt_questions aq join attempts a on a.id = aq.attempt_id
      where a.user_id = v_uid group by aq.question_id
    ) s on s.question_id = q.id
    where q.active
    order by coalesce(s.seen, 0), s.last_seen nulls first, random()
    limit 150
  ) p;

  return v_id;
end $$;

create function get_exam(p_attempt uuid) returns json
language sql security definer set search_path = public as $$
  select json_build_object(
    'expires_at', a.expires_at,
    'server_now', now(),
    'questions', (
      select json_agg(json_build_object(
        'position', aq.position,
        'stem', q.stem,
        'options', (select json_agg(json_build_object('key', o.k, 'text', q.options[o.k]) order by o.n)
                    from unnest(aq.option_order) with ordinality o(k, n)),
        'selected', aq.selected,
        'marked', aq.marked
      ) order by aq.position)
      from attempt_questions aq join questions q on q.id = aq.question_id
      where aq.attempt_id = a.id
    )
  )
  from attempts a
  where a.id = p_attempt and a.user_id = auth.uid()
    and a.submitted_at is null and a.expires_at > now()
$$;

create function save_answer(p_attempt uuid, p_position int, p_selected smallint, p_marked boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  update attempt_questions aq set selected = p_selected, marked = p_marked
  from attempts a
  where a.id = aq.attempt_id and a.id = p_attempt and aq.position = p_position
    and a.user_id = auth.uid() and a.submitted_at is null and now() <= a.expires_at;
  if not found then raise exception 'Answer not saved: exam closed'; end if;
end $$;

create function submit_exam(p_attempt uuid) returns int
language plpgsql security definer set search_path = public as $$
declare v_score int;
begin
  update attempts
  set submitted_at = coalesce(submitted_at, least(now(), expires_at)),
      score = score_of(id)
  where id = p_attempt and user_id = auth.uid()
  returning score into v_score;
  return v_score;
end $$;

create function get_result(p_attempt uuid) returns json
language sql security definer set search_path = public as $$
  select json_build_object(
    'score', a.score,
    'total', (select count(*) from attempt_questions where attempt_id = a.id),
    'pass_percent', (select pass_percent from settings where id = 1),
    'submitted_at', a.submitted_at,
    'topics', (
      select json_agg(t) from (
        select q.topic, count(*) as total,
               count(*) filter (where aq.selected = q.correct) as correct
        from attempt_questions aq join questions q on q.id = aq.question_id
        where aq.attempt_id = a.id group by q.topic order by q.topic
      ) t
    ),
    'review', (
      select json_agg(json_build_object(
        'position', aq.position, 'stem', q.stem, 'options', q.options,
        'selected', aq.selected, 'correct', q.correct, 'explanation', q.explanation
      ) order by aq.position)
      from attempt_questions aq join questions q on q.id = aq.question_id
      where aq.attempt_id = a.id
    )
  )
  from attempts a
  where a.id = p_attempt and a.user_id = auth.uid() and a.submitted_at is not null
$$;

revoke execute on function score_of(uuid), handle_new_user(), finalize_expired()
  from public, anon, authenticated;
grant execute on function finalize_expired() to service_role;

revoke execute on function start_exam(), get_exam(uuid),
  save_answer(uuid,int,smallint,boolean), submit_exam(uuid), get_result(uuid)
  from public, anon;
grant execute on function start_exam(), get_exam(uuid),
  save_answer(uuid,int,smallint,boolean), submit_exam(uuid), get_result(uuid)
  to authenticated;
