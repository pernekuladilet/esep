-- Налоговый кодекс РК с 2026 года убрал патент и розничный налог. Переносим
-- существующие бизнесы на новые режимы.
--   patent     -> self_employed (ближе всего по духу: физлицо без наёмных)
--   retail_tax -> simplified    (тот же принцип % от дохода, форма 910.00)
-- 'simplified' и 'general' не трогаем.
--
-- Порядок важен: сначала снимаем старый check (иначе update на
-- 'self_employed' не пройдёт — старое ограничение его не знает), потом
-- переносим данные, и только потом добавляем новый check с финальным
-- набором значений.
alter table public.businesses drop constraint businesses_tax_regime_check;

update public.businesses set tax_regime = 'self_employed' where tax_regime = 'patent';
update public.businesses set tax_regime = 'simplified' where tax_regime = 'retail_tax';

alter table public.businesses add constraint businesses_tax_regime_check
  check (tax_regime in ('simplified', 'self_employed', 'general'));
