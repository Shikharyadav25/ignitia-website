-- Synthetic dates and prices are for local checkout testing only.
insert into events(edition_id,slug,title,category,summary,description,venue,starts_at,ends_at,fee_paise,registration_status,featured)
select e.id, 'demo-' || n, 'Demo Event ' || n,
       (array['TECHNICAL','CULTURAL','LITERARY','SPORTS','WORKSHOP'])[(n-1)%5+1],
       'Local demonstration', 'Details TBA. Synthetic fixture for testing only.', 'TBA',
       timestamptz '2030-01-01 00:30+05:30' + ((n-1)/3) * interval '1 day' + (n-1) * interval '1 hour',
       timestamptz '2030-01-01 01:30+05:30' + ((n-1)/3) * interval '1 day' + (n-1) * interval '1 hour',
       case when n=2 then 100 else 0 end,
       case n when 7 then 'CLOSED' when 8 then 'COMING_SOON' else 'OPEN' end, n<=3
from editions e cross join generate_series(1,8) n where e.is_current;

insert into editions(slug,name,starts_at,is_published) values
  ('demo-archive-1','Demo archive 1','2025-01-01T00:00:00+05:30',true),
  ('demo-archive-2','Demo archive 2','2024-01-01T00:00:00+05:30',true);
insert into gallery_assets(edition_id,src,thumb_src,alt,caption,width,height,display_order)
select e.id,'/gallery/demo.svg','/gallery/demo.svg','Demo photo placeholder','Local demonstration',1200,800,n
from editions e cross join generate_series(1,6) n where e.slug like 'demo-archive-%';
