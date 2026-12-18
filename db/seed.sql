-- PipelinePro — seed data matching the in-app demo dataset (fictional).
insert into companies (name, city) values
  ('Kestrel Freight Lines', 'Leeds'),
  ('Thornbury Grocers', 'London'),
  ('Fenwick Dental Group', 'Berlin'),
  ('Corvid Mutual', 'London'),
  ('Loom & Ledger Homeware', 'Dublin'),
  ('Pinnacle Physio', 'Manchester'),
  ('Saltmarsh Foods', 'Rotterdam'),
  ('Vantage Legal', 'Gothenburg')
on conflict (name) do nothing;

insert into deals (title, value_usd, stage, probability, expected_close, source)
select v.title, v.value_usd, v.stage::deal_stage, v.probability, v.expected_close::date, v.source
from (values
  ('Telematics for 118 rigs, depots in Leeds + Hull', 48250, 'Negotiation', 73, '2026-12-29', 'Referral'),
  ('Warehouse picking app — replaces paper lists', 31940, 'Proposal', 54, '2027-01-12', 'Inbound demo'),
  ('Till refresh, 14 shops', 27450, 'Qualified', 38, '2027-01-20', 'Trade show'),
  ('Support & SLA renewal, 3 years', 18760, 'Won', 100, '2026-12-10', 'Existing customer'),
  ('Checkout rebuild before spring catalogue', 41900, 'Proposal', 61, '2027-01-08', 'Inbound demo'),
  ('Policyholder portal — claims without the phone queue', 53720, 'Negotiation', 79, '2026-12-31', 'Referral'),
  ('Legacy CRM migration off the 2009 system', 31240, 'Lost', 0, '2026-11-28', 'Cold outreach')
) as v(title, value_usd, stage, probability, expected_close, source);
