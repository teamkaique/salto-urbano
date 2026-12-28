-- SALTO URBANO: progresso na nuvem + ranking online. Projeto certo: tansaslfxbigmdesbscc
-- Cole tudo no SQL Editor do Supabase do jogo e toque em Run. Nao apaga nada e pode rodar de novo.

-- Trava: so roda no projeto do jogo (o que tem a tabela "corridas"). Em outro projeto, como o do Pulso, para aqui e nao cria nada.
do $$ begin if to_regclass('public.corridas') is null then raise exception 'Projeto errado: este nao e o Supabase do Salto Urbano. Nada foi criado.'; end if; end $$;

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


-- Ranking online do Salto Urbano: uma linha por jogador, fase e dificuldade, só com o melhor resultado.
-- Como ligar: painel do Supabase > SQL Editor > cole este arquivo inteiro > Run. Pode rodar de novo sem perder nada.
-- Depois, em projeto/ranking.js, troque LIGADO = false por LIGADO = true.
--
-- O jogo nunca lê nem escreve nas tabelas: só chama ranking_enviar, ranking_ler e ranking_sair.
-- O aparelho guarda um número secreto; aqui fica só o resumo (sha256) dele, e nenhuma leitura o devolve.
-- Os limites abaixo barram número impossível e enxurrada. Não provam que a corrida aconteceu: quem altera o próprio jogo ainda consegue mandar um resultado plausível.

create table if not exists public.ranking_jogadores (
  id bigint generated always as identity primary key,
  chave bytea not null unique,
  nome text not null,
  criado timestamptz not null default now(),
  janela timestamptz not null default now(),
  envios smallint not null default 0
);
create index if not exists ranking_jogadores_criado on public.ranking_jogadores (criado);

create table if not exists public.ranking_recordes (
  jogador bigint not null references public.ranking_jogadores (id) on delete cascade,
  fase smallint not null check (fase between 1 and 99),
  dif smallint not null check (dif between 0 and 2),            -- 0 fácil, 1 normal, 2 difícil
  pontos integer not null check (pontos between 1 and 2000000),
  tempo integer not null check (tempo between 800 and 360000),  -- centésimos de segundo
  combo smallint not null default 0 check (combo between 0 and 999),
  quando timestamptz not null default now(),
  primary key (jogador, fase, dif)
);
-- a ordem da lista: mais pontos, depois menos tempo, depois quem fez primeiro
create index if not exists ranking_recordes_lista on public.ranking_recordes (fase, dif, pontos desc, tempo, quando, jogador);

alter table public.ranking_jogadores enable row level security;
alter table public.ranking_recordes enable row level security;
revoke all on table public.ranking_jogadores, public.ranking_recordes from public, anon, authenticated;

-- apelido limpo, ou null quando não serve: 2 a 14 letras, números, espaço, ponto, traço ou sublinhado, e sem palavrão
create or replace function public.ranking_nome(p text) returns text language plpgsql immutable set search_path = '' as $$
declare n text; junto text; partes text[];
begin
  if p is null or length(p) > 60 then return null; end if;
  n := btrim(regexp_replace(normalize(p, NFC), '\s+', ' ', 'g'));
  if n !~ '^[A-Za-z0-9ÀÁÂÃÄÇÈÉÊËÌÍÎÏÑÒÓÔÕÖÙÚÛÜàáâãäçèéêëìíîïñòóôõöùúûü _.-]{2,14}$' or n !~ '[A-Za-z0-9À-ü]' then return null; end if;
  junto := translate(lower(n), 'àáâãäçèéêëìíîïñòóôõöùúûü013457', 'aaaaaceeeeiiiinooooouuuuoieast');
  partes := regexp_split_to_array(regexp_replace(junto, '(.)\1+', '\1', 'g'), '[^a-z]+');
  junto := regexp_replace(regexp_replace(junto, '[^a-z]', '', 'g'), '(.)\1+', '\1', 'g'); -- "p o r r a" e "poooorra" viram "pora"
  if junto ~ '(caralho|kralho|buceta|boceta|cuzao|cuzinho|arombad|piroca|punheta|xoxota|xereca|xana|foder|fodase|fodido|viado|vagabund|putaria|filhadaputa|filhodaputa|hitler|nazis|estupr|pedofil)' then return null; end if;
  if junto = any (array['puta','puto','putas','cu','cus','merda','pora','foda','pica','rola','pinto','bosta','corno','fdp','pqp','vsf','vtnc','tnc','nazi']) then return null; end if;
  if partes && array['puta','puto','putas','cu','cus','merda','pora','foda','pica','bosta','corno','fdp','pqp','vsf','vtnc','tnc','nazi'] then return null; end if;
  return n;
end $$;

-- limpeza: cada lista guarda os 1000 primeiros, e jogador sem nenhum recorde some depois de um dia
create or replace function public.ranking_limpar() returns void language sql security definer set search_path = '' as $$
  delete from public.ranking_recordes r using (
    select jogador, fase, dif, row_number() over (partition by fase, dif order by pontos desc, tempo, quando, jogador) as pos from public.ranking_recordes
  ) q where q.pos > 1000 and r.jogador = q.jogador and r.fase = q.fase and r.dif = q.dif;
  delete from public.ranking_jogadores j where j.criado < now() - interval '1 day' and j.janela < now() - interval '1 day'
    and not exists (select 1 from public.ranking_recordes r where r.jogador = j.id);
$$;

-- p_lista: [{"f":fase de 1 a 99,"d":0 a 2,"s":pontos,"t":centésimos,"c":combo}, …], até 60; vazia só troca o apelido.
-- devolve {"ok":true,"n":gravados} ou {"erro":"id" | "nome" | "dados" | "calma" | "cheio"}
create or replace function public.ranking_enviar(p_id text, p_nome text, p_lista jsonb default '[]') returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_nome text; v_chave bytea; j public.ranking_jogadores; v_n integer := 0;
begin
  if p_id is null or p_id !~ '^[0-9a-f]{32}$' then return '{"erro":"id"}'; end if;
  v_nome := public.ranking_nome(p_nome); if v_nome is null then return '{"erro":"nome"}'; end if;
  if p_lista is null or jsonb_typeof(p_lista) <> 'array' or length(p_lista::text) > 8000 or jsonb_array_length(p_lista) > 60 then return '{"erro":"dados"}'; end if;
  v_chave := sha256(convert_to(p_id, 'UTF8'));
  select * into j from public.ranking_jogadores where chave = v_chave for update;
  if not found then
    -- freio geral: um programa criando jogadores em massa para aqui
    if (select count(*) from public.ranking_jogadores where criado > now() - interval '1 hour') >= 500 then return '{"erro":"cheio"}'; end if;
    insert into public.ranking_jogadores (chave, nome) values (v_chave, v_nome) on conflict (chave) do nothing;
    select * into j from public.ranking_jogadores where chave = v_chave for update;
  end if;
  -- freio por jogador: 30 envios por hora
  if j.janela < now() - interval '1 hour' then j.envios := 0; j.janela := now(); end if;
  if j.envios >= 30 then return '{"erro":"calma"}'; end if;
  update public.ranking_jogadores set nome = v_nome, envios = j.envios + 1, janela = j.janela where id = j.id;
  begin
    insert into public.ranking_recordes as r (jogador, fase, dif, pontos, tempo, combo)
      select distinct on (x.f, x.d) j.id, x.f, x.d, x.s, x.t, least(greatest(coalesce(x.c, 0), 0), 999)
      from jsonb_to_recordset(p_lista) as x(f integer, d integer, s integer, t integer, c integer)
      -- o teto acompanha o tempo de corrida: ninguém faz um milhão de pontos em vinte segundos
      where x.f between 1 and 99 and x.d between 0 and 2 and x.t between 800 and 360000 and x.s between 1 and least(2000000, 60000 + x.t::bigint * 40)
      order by x.f, x.d, x.s desc, x.t
    on conflict (jogador, fase, dif) do update set pontos = excluded.pontos, tempo = excluded.tempo, combo = excluded.combo, quando = now()
      where excluded.pontos > r.pontos or excluded.pontos = r.pontos and excluded.tempo < r.tempo;
    get diagnostics v_n = row_count;
  exception when others then return '{"erro":"dados"}';
  end;
  if random() < 0.02 then perform public.ranking_limpar(); end if;
  return jsonb_build_object('ok', true, 'n', v_n);
end $$;

-- os 20 primeiros e o lugar de quem pergunta, em um pedido só: {"t":total,"l":[[nome,pontos,centésimos,combo],…],"eu":[lugar,pontos,centésimos,combo,nome] ou null}
create or replace function public.ranking_ler(p_fase integer, p_dif integer, p_id text default null) returns jsonb language sql stable security definer set search_path = '' as $$
  with eu as (
    select r.*, j.nome from public.ranking_jogadores j join public.ranking_recordes r on r.jogador = j.id and r.fase = p_fase and r.dif = p_dif
    where p_id ~ '^[0-9a-f]{32}$' and j.chave = sha256(convert_to(p_id, 'UTF8'))
  )
  select jsonb_build_object(
    't', (select count(*) from public.ranking_recordes r where r.fase = p_fase and r.dif = p_dif),
    'l', coalesce((select jsonb_agg(jsonb_build_array(j.nome, q.pontos, q.tempo, q.combo) order by q.pontos desc, q.tempo, q.quando, q.jogador)
      from (select * from public.ranking_recordes r where r.fase = p_fase and r.dif = p_dif order by r.pontos desc, r.tempo, r.quando, r.jogador limit 20) q join public.ranking_jogadores j on j.id = q.jogador), '[]'::jsonb),
    'eu', (select jsonb_build_array(1 + (select count(*) from public.ranking_recordes r where r.fase = p_fase and r.dif = p_dif
      and (r.pontos > e.pontos or r.pontos = e.pontos and (r.tempo, r.quando, r.jogador) < (e.tempo, e.quando, e.jogador))), e.pontos, e.tempo, e.combo, e.nome) from eu e));
$$;

-- sair do ranking: apaga o apelido e todos os recordes de quem pede
create or replace function public.ranking_sair(p_id text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if p_id is null or p_id !~ '^[0-9a-f]{32}$' then return '{"erro":"id"}'; end if;
  delete from public.ranking_jogadores where chave = sha256(convert_to(p_id, 'UTF8'));
  return '{"ok":true}';
end $$;

revoke all on function public.ranking_nome(text), public.ranking_limpar(), public.ranking_enviar(text, text, jsonb), public.ranking_ler(integer, integer, text), public.ranking_sair(text) from public, anon, authenticated;
grant execute on function public.ranking_enviar(text, text, jsonb), public.ranking_ler(integer, integer, text), public.ranking_sair(text) to anon, authenticated;
notify pgrst, 'reload schema';

-- Tirar um nome da lista (moderação): delete from public.ranking_jogadores where nome = 'Fulano';
-- Desfazer tudo: drop function public.ranking_enviar(text, text, jsonb), public.ranking_ler(integer, integer, text), public.ranking_sair(text), public.ranking_limpar(), public.ranking_nome(text); drop table public.ranking_recordes, public.ranking_jogadores;


-- Conferencia: a resposta tem que mostrar 4 tabelas e 5 funcoes
select (select count(*) from pg_tables where schemaname = 'public' and tablename in ('progressos','progresso_freio','ranking_jogadores','ranking_recordes')) as tabelas, (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('progresso_ler','progresso_guardar','ranking_enviar','ranking_ler','ranking_sair')) as funcoes;
