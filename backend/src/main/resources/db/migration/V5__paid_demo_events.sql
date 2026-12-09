insert into events(
  edition_id, slug, title, category, summary, description, rules, venue,
  starts_at, ends_at, fee_paise, registration_status, featured, is_demo
)
select edition.id, demo.slug, demo.title, demo.category, demo.summary, demo.description,
       demo.rules, demo.venue, demo.starts_at, demo.ends_at, demo.fee_paise, 'OPEN', false, true
from editions edition
cross join (values
  ('circuit-lab', 'Circuit Lab', 'TECHNICAL',
   'Build and debug a motion-sensing circuit in pairs.',
   'Work through a guided build with a low-voltage sensor, then test and troubleshoot it with a partner.',
   array['Work in pairs at the bench.', 'Use the listed low-voltage kit during the session.'],
   'Innovation Lab', timestamptz '2027-01-16 11:45+05:30', timestamptz '2027-01-16 13:00+05:30', 7900),
  ('stagecraft-workshop', 'Stagecraft Workshop', 'WORKSHOP',
   'Try live sound cues and learn how a stage changeover works.',
   'Work through a sample soundcheck and cue sheet in small groups. The session ends with a short practice changeover.',
   array['Take turns using the controls.', 'Follow the facilitator’s instructions at the mixing desk.'],
   'Main Auditorium', timestamptz '2027-01-17 13:00+05:30', timestamptz '2027-01-17 14:30+05:30', 12900)
) as demo(slug, title, category, summary, description, rules, venue, starts_at, ends_at, fee_paise)
where edition.slug = 'ignitia' and edition.is_current and edition.is_published
  and edition.starts_at = timestamptz '2027-01-16 10:00+05:30'
  and exists (select 1 from events event where event.edition_id = edition.id and event.is_demo)
on conflict (edition_id, slug) do nothing;
