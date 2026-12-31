create table sources(
  source_id text primary key,
  name text, url text, license text, note text
);
create table posts(
  id integer primary key,
  grp text check(grp in ('학생','비학생')),  -- student / non-student
  source_id text references sources,
  author_no integer,     -- random number, not an id from the source
  age integer,           -- non-student bloggers only
  who text,              -- grade, age band or occupation
  year integer,
  assignment text,       -- essay prompt, null for blogs
  text text,             -- the passage to show and search
  full_text text,        -- whole essay, null in the committed file
  opinion_marks integer  -- number of opinion phrases, fixed at 3 for essays
);
create index pg on posts(grp, source_id);
create virtual table posts_fts using fts5(text, assignment, content='posts', content_rowid='id', tokenize='porter');
