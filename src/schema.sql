CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY,
  language text NOT NULL DEFAULT 'hinglish',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dreams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  text text NOT NULL,
  short text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'achieved', 'dropped')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dream_id uuid NOT NULL REFERENCES dreams ON DELETE CASCADE,
  position int NOT NULL,
  title text NOT NULL,
  when_label text NOT NULL DEFAULT '',
  done_at timestamptz
);

-- One row per task per day. Moving a task to tomorrow closes today's row and
-- opens a new one, so what happened each day is never rewritten.
CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  dream_id uuid REFERENCES dreams ON DELETE CASCADE,
  title text NOT NULL,
  day date NOT NULL,
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'done', 'postponed', 'rested')),
  times_moved int NOT NULL DEFAULT 0,
  challenge_started_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tasks_by_day ON tasks (user_id, day);

-- Everything that happened, only ever added to. Excuse memory reads from here.
CREATE TABLE IF NOT EXISTS events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  task_id uuid REFERENCES tasks ON DELETE SET NULL,
  type text NOT NULL CHECK (type IN ('excuse', 'defied', 'started', 'done', 'postponed', 'rested', 'laughed', 'outdated')),
  kind text,          -- what sort of excuse: tired, phone, later...
  text text,          -- the excuse, in their words
  line_id text,       -- the library line Aunty built on, if any
  day date NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS events_by_user ON events (user_id, type, at);

-- What the user has chosen. Added here so that an older database keeps its data.
ALTER TABLE users ADD COLUMN IF NOT EXISTS level int NOT NULL DEFAULT 2;
ALTER TABLE users ALTER COLUMN level SET DEFAULT 2;                          -- Taana Specialist is the main experience
ALTER TABLE users ADD COLUMN IF NOT EXISTS adult_ok_at timestamptz;          -- said they are 18 or older
ALTER TABLE users ADD COLUMN IF NOT EXISTS paused boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS jokes_off boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS memory_on boolean NOT NULL DEFAULT true;

-- How she answered an excuse, so that she can try something else next time.
ALTER TABLE events ADD COLUMN IF NOT EXISTS approach text;

-- Aunty's Case Files: one recurring pattern and a count. The pattern is always
-- one of our own phrases from data/lafde.json, never the user's words.
CREATE TABLE IF NOT EXISTS case_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  category text NOT NULL,
  pattern text NOT NULL,
  times int NOT NULL DEFAULT 1,
  last_day date NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'muted')),
  UNIQUE (user_id, category)
);

-- What the user stands to gain (the O in WOOP), a smaller challenge, and a pause in it.
ALTER TABLE dreams ADD COLUMN IF NOT EXISTS outcome text;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS minutes int NOT NULL DEFAULT 10;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS challenge_paused_at timestamptz;

-- "When this gets in the way, I will do that." One rule per kind of lafda, in the
-- user's own words. The "when" half is our phrase from data/lafde.json.
CREATE TABLE IF NOT EXISTS plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  category text NOT NULL,
  then_do text NOT NULL,
  UNIQUE (user_id, category)
);

-- How often each saved line has been said to someone, so that nothing comes back
-- until everything else that fits has been used. Only our own line ids.
CREATE TABLE IF NOT EXISTS heard (
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  line_id text NOT NULL,
  times int NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, line_id)
);

-- Estimated rupees spent on Sarvam each day, so a restart does not reset the limit.
CREATE TABLE IF NOT EXISTS api_spend (day date PRIMARY KEY, rupees float8 NOT NULL);

-- The 3D city. One row per person for how they look and how Zoya talks to them.
CREATE TABLE IF NOT EXISTS worlds (
  user_id uuid PRIMARY KEY REFERENCES users ON DELETE CASCADE,
  look jsonb,
  lang text NOT NULL DEFAULT 'en' CHECK (lang IN ('en', 'hi')),
  tone text NOT NULL DEFAULT 'dry' CHECK (tone IN ('gentle', 'dry', 'blunt')),
  sleep_at text, wake_at text, -- HH:MM, in Indian time
  room jsonb NOT NULL DEFAULT '[]', -- earned things they have put away
  up_on date -- the last morning they said they were up
);
-- Which of Zoya's voices they picked. Added later, so older databases get it here.
ALTER TABLE worlds ADD COLUMN IF NOT EXISTS voice text NOT NULL DEFAULT 'shalini';
-- What Zoya calls them, and how far into her welcome they are (9 is done).
ALTER TABLE worlds ADD COLUMN IF NOT EXISTS name text;
ALTER TABLE worlds ADD COLUMN IF NOT EXISTS welcome int NOT NULL DEFAULT 0;
-- The last few turns with Zoya. Emptied after a week, when memory is off, and by "Forget".
ALTER TABLE worlds ADD COLUMN IF NOT EXISTS chat jsonb;
ALTER TABLE worlds ADD COLUMN IF NOT EXISTS chat_at timestamptz;
-- When they chose the power cut, the optional challenge. Empty means it is off, as it is for everyone at first.
ALTER TABLE worlds ADD COLUMN IF NOT EXISTS challenge_at timestamptz;
-- Goals the person has read and approved. A draft is never saved.
CREATE TABLE IF NOT EXISTS goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  title text NOT NULL,
  why text NOT NULL DEFAULT '',
  district text NOT NULL CHECK (district IN ('home', 'work', 'learn', 'play')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'achieved', 'dropped')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS missions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  goal_id uuid NOT NULL REFERENCES goals ON DELETE CASCADE,
  title text NOT NULL,
  first_step text NOT NULL DEFAULT '',
  done_when text NOT NULL DEFAULT '',
  type text NOT NULL DEFAULT 'side' CHECK (type IN ('main', 'side', 'daily', 'milestone')),
  place text NOT NULL DEFAULT 'flat' CHECK (place IN ('flat', 'gym', 'cowork', 'class', 'park')), -- where in the city it is started
  minutes int NOT NULL DEFAULT 15,
  difficulty int NOT NULL DEFAULT 1 CHECK (difficulty BETWEEN 1 AND 3),
  status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'accepted', 'active', 'paused', 'completed', 'postponed', 'abandoned')),
  worked_seconds int NOT NULL DEFAULT 0,
  started_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS missions_by_user ON missions (user_id, status);
-- Every change of state, only ever added to.
CREATE TABLE IF NOT EXISTS mission_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  mission_id uuid NOT NULL REFERENCES missions ON DELETE CASCADE,
  from_state text NOT NULL,
  to_state text NOT NULL,
  progress boolean NOT NULL DEFAULT false, -- real work was recorded
  day date NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
-- A change in the city. It cannot exist without the recorded work that earned it.
CREATE TABLE IF NOT EXISTS unlocks (
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  item text NOT NULL,
  event_id bigint NOT NULL REFERENCES mission_events ON DELETE CASCADE,
  PRIMARY KEY (user_id, item)
);

-- What the person has said about a pattern in what gets in their way: their own wording, or "leave this one alone".
-- The count itself is never stored: it is read from their own recorded obstacles each time.
CREATE TABLE IF NOT EXISTS pattern_notes (
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  kind text NOT NULL,
  note text,
  off boolean NOT NULL DEFAULT false,
  asked_at timestamptz, -- when a plan was last offered, so that it isn't offered every time
  PRIMARY KEY (user_id, kind)
);
-- Focus sessions. The length is in seconds, and empty means the mission's own minutes, so it can be extended without rewriting the mission.
ALTER TABLE missions ADD COLUMN IF NOT EXISTS target_seconds int;
-- Whether a finished mission adds to the city. Everything finished before this existed still counts.
ALTER TABLE missions ADD COLUMN IF NOT EXISTS counts boolean NOT NULL DEFAULT true;

-- Outfits and colours someone has saved. Kept apart from `look`, which friends can see.
ALTER TABLE worlds ADD COLUMN IF NOT EXISTS wardrobe jsonb;
-- Groundwork only: nothing is sold, no route writes here, and everything in the game is free. If something is ever
-- sold, a row goes in after the server has checked the payment itself. Kept apart from looks and from progress.
CREATE TABLE IF NOT EXISTS entitlements (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  feature text NOT NULL,
  source text NOT NULL,        -- who confirmed it, such as a payment provider
  reference text,              -- their number for it, so that one payment counts once
  granted_at timestamptz NOT NULL DEFAULT now(),
  until timestamptz,
  revoked_at timestamptz,
  UNIQUE (source, reference)
);
