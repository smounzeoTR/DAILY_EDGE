-- Lot 11: two paid plans (standard, premium). A new enum value cannot be used in the migration
-- that adds it: the schema change comes in the next file.
alter type public.subscription_plan add value if not exists 'standard' before 'premium';
