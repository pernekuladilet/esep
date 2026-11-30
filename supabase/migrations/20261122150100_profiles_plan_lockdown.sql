-- The original grant (20261122091000_grants.sql) gave `authenticated` a
-- table-wide UPDATE on profiles, and the profiles_update_own RLS policy has
-- no column restriction either — so any signed-in user could currently run
-- `.from("profiles").update({ plan: "business" })` on their own row and
-- self-upgrade for free. Column-level GRANTs are the right tool here (RLS
-- filters rows, not columns): only `language` is ever updated by app code
-- (the locale switcher) and must stay self-service; `plan` must only ever be
-- changed by the admin panel's service-role client, which bypasses GRANTs
-- and RLS entirely and is unaffected by this.
revoke update on public.profiles from authenticated;
grant update (language) on public.profiles to authenticated;
