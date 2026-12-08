alter table events add column is_demo boolean not null default false;

-- Fill the unannounced edition before a real festival date is published.
with demo_edition as (
  update editions
  set starts_at = timestamptz '2027-01-16 10:00+05:30',
      ends_at = timestamptz '2027-01-17 16:00+05:30',
      tagline = 'Demo programme. Dates, venues and fees are illustrative.'
  where slug = 'ignitia' and is_current and starts_at is null
  returning id
)
insert into events(
  edition_id, slug, title, category, summary, description, venue, starts_at, ends_at,
  fee_paise, registration_status, featured, is_demo
)
select d.id, v.slug, v.title, v.category, v.summary, v.description, v.venue,
       v.starts_at::timestamptz, v.ends_at::timestamptz, v.fee_paise, 'OPEN', v.featured, true
from demo_edition d cross join (values
  ('code-relay', 'Code Relay', 'TECHNICAL',
   'Solve short coding challenges in pairs.',
   'Work through timed coding puzzles with a partner. The sample session starts with a walkthrough and ends with a short debrief.',
   'Innovation Lab', '2027-01-16 10:00+05:30', '2027-01-16 11:30+05:30', 0, true),
  ('design-sprint', 'Design Sprint', 'WORKSHOP',
   'Sketch and test an interface in 90 minutes.',
   'Use a short brief to sketch a paper prototype. Swap prototypes with another group and use their feedback to revise your design.',
   'Design Studio', '2027-01-16 13:30+05:30', '2027-01-16 15:00+05:30', 4900, true),
  ('open-mic', 'Open Mic', 'LITERARY',
   'Read a poem, tell a story or perform a short set.',
   'Bring one short piece of your own work. Each sample slot is up to five minutes, followed by a brief changeover.',
   'Courtyard Stage', '2027-01-17 11:00+05:30', '2027-01-17 12:30+05:30', 0, true),
  ('acoustic-afternoon', 'Acoustic Afternoon', 'CULTURAL',
   'A small showcase for acoustic sets.',
   'Listen to short acoustic sets by student performers during the final session of the sample programme.',
   'Main Auditorium', '2027-01-17 15:00+05:30', '2027-01-17 16:00+05:30', 9900, false)
) as v(slug,title,category,summary,description,venue,starts_at,ends_at,fee_paise,featured);
