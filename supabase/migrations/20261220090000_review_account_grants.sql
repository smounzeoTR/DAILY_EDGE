-- review:seed (service role) checks the reviewers' address setup: execute granted explicitly
-- (remote projects do not give it through default privileges)
grant execute on function public.uses_password_sign_in(text) to service_role;
grant execute on function public.password_accounts_besides_review() to service_role;
