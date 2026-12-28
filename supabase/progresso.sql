-- Salto Urbano: progresso na nuvem (moedas, compras, fases e recordes de uma pessoa em mais de um aparelho).
-- Como usar: painel do Supabase do jogo > SQL Editor > colar tudo > Run. Pode rodar de novo quantas vezes quiser: não apaga nada.
-- Depois, em projeto/nuvem.js, trocar LIGADA para true.
--
-- Não há senha nem cadastro. O aparelho sorteia um código de 12 letras; quem tem o código usa o progresso. O banco guarda só a impressão digital (SHA-256) dele.
-- A chave publicável não lê nem escreve na tabela: só chama as duas funções do fim, que conferem tudo.

create table if not exists public.progressos (
  h     bytea primary key,                 -- SHA-256 do código
  n     integer not null,                  -- versão: sobe 1 a cada gravação
  d     jsonb   not null,                  -- o progresso
  ids   text[]  not null default '{}',     -- últimos pedidos aceitos: o mesmo pedido, repetido por falha de rede, não grava duas vezes
  dia   date    not null default (now() at time zone 'utc')::date,
  vezes integer not null default 1,        -- gravações neste dia
  em    timestamptz not null default now()
);
create index if not exists progressos_em on public.progressos (em);

-- freio contra abuso: por endereço (embaralhado com o dia, sem guardar o IP) e por dia; as linhas somem em dois dias
create table if not exists public.progresso_freio (
  quem  text not null,
  dia   date not null,
  novos integer not null default 0,        -- códigos criados
  erros integer not null default 0,        -- códigos que não existem
  primary key (quem, dia)
);

alter table public.progressos      enable row level security;
alter table public.progresso_freio enable row level security;
revoke all on public.progressos, public.progresso_freio from public, anon, authenticated;

create or replace function public.progresso_quem() returns text language sql stable set search_path = '' as $$
  select md5('salto:' || (now() at time zone 'utc')::date || ':' || coalesce(c ->> 'cf-connecting-ip', split_part(c ->> 'x-forwarded-for', ',', 1), '?'))
  from (select coalesce(nullif(current_setting('request.headers', true), '')::json, '{}'::json) as c) x
$$;

-- Ler: p_n é a versão que o aparelho já tem. Se for a atual, a resposta vai sem o progresso, em poucos bytes.
create or replace function public.progresso_ler(p_cod text, p_n integer default 0) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare r record; q text; hoje date := (now() at time zone 'utc')::date;
begin
  if p_cod is null or p_cod !~ '^[A-HJKMNP-Z2-9]{12}$' then return jsonb_build_object('ok', false, 'erro', 'codigo'); end if;
  select p.n, p.d into r from public.progressos p where p.h = sha256(convert_to('salto-progresso:' || p_cod, 'UTF8'));
  if found then
    if r.n = p_n then return jsonb_build_object('ok', true, 'n', r.n); end if;
    return jsonb_build_object('ok', true, 'n', r.n, 'd', r.d);
  end if;
  q := public.progresso_quem();
  insert into public.progresso_freio as f (quem, dia, erros) values (q, hoje, 1) on conflict (quem, dia) do update set erros = f.erros + 1 returning f.erros into r;
  if r.erros > 200 then return jsonb_build_object('ok', false, 'erro', 'freio'); end if;
  return jsonb_build_object('ok', false, 'erro', 'nao_existe');
end $$;

-- Guardar: só grava por cima da versão que o aparelho conhecia (p_n). Se outro aparelho gravou antes, devolve o que está lá, para juntar e tentar de novo.
create or replace function public.progresso_guardar(p_cod text, p_n integer, p_id text, p_d jsonb) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare r record; k bytea; q text; c integer; hoje date := (now() at time zone 'utc')::date;
begin
  if p_cod is null or p_cod !~ '^[A-HJKMNP-Z2-9]{12}$' then return jsonb_build_object('ok', false, 'erro', 'codigo'); end if;
  if p_n is null or p_n < 0 or p_n > 2000000000 or p_id is null or p_id !~ '^[a-z0-9]{8,20}$' or jsonb_typeof(p_d) is distinct from 'object' then return jsonb_build_object('ok', false, 'erro', 'pedido'); end if;
  if octet_length(p_d::text) > 32000 then return jsonb_build_object('ok', false, 'erro', 'tamanho'); end if;
  k := sha256(convert_to('salto-progresso:' || p_cod, 'UTF8'));
  select * into r from public.progressos p where p.h = k for update;
  if not found then
    q := public.progresso_quem();
    select coalesce(sum(f.novos), 0) into c from public.progresso_freio f where f.dia = hoje;
    if c >= 5000 then return jsonb_build_object('ok', false, 'erro', 'freio'); end if;
    insert into public.progresso_freio as f (quem, dia, novos) values (q, hoje, 1) on conflict (quem, dia) do update set novos = f.novos + 1 returning f.novos into c;
    if c > 40 then return jsonb_build_object('ok', false, 'erro', 'freio'); end if;
    -- faxina de carona, sem tarefa agendada: progresso parado há 18 meses e freios velhos. O aparelho guarda a sua cópia e recria a linha se voltar
    delete from public.progressos p where p.h in (select v.h from public.progressos v where v.em < now() - interval '18 months' limit 50);
    delete from public.progresso_freio f where f.dia < hoje - 2;
    insert into public.progressos (h, n, d, ids) values (k, p_n + 1, p_d, array[p_id]) on conflict (h) do nothing;
    if found then return jsonb_build_object('ok', true, 'n', p_n + 1); end if;
    select * into r from public.progressos p where p.h = k for update; -- dois aparelhos criaram ao mesmo tempo
  end if;
  if p_id = any (r.ids) then -- este pedido já tinha entrado; a resposta é que se perdeu
    if r.n = p_n + 1 then return jsonb_build_object('ok', true, 'n', r.n); end if;
    return jsonb_build_object('ok', true, 'n', r.n, 'd', r.d);
  end if;
  if r.n <> p_n then return jsonb_build_object('ok', false, 'erro', 'versao', 'n', r.n, 'd', r.d); end if;
  if r.dia = hoje and r.vezes >= 400 then return jsonb_build_object('ok', false, 'erro', 'freio'); end if;
  update public.progressos p set n = p_n + 1, d = p_d, ids = (array[p_id] || r.ids)[1:30], dia = hoje, vezes = case when r.dia = hoje then r.vezes + 1 else 1 end, em = now() where p.h = k;
  return jsonb_build_object('ok', true, 'n', p_n + 1);
end $$;

revoke all on function public.progresso_quem() from public, anon, authenticated;
revoke all on function public.progresso_ler(text, integer), public.progresso_guardar(text, integer, text, jsonb) from public;
grant execute on function public.progresso_ler(text, integer), public.progresso_guardar(text, integer, text, jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
