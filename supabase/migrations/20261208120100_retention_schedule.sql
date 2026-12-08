-- Nightly retention purge at 03:15 UTC (04:15 Lagos) using pg_cron, available on Supabase.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('nbbc-purge-expired', '15 3 * * *', $$select public.purge_expired()$$);
