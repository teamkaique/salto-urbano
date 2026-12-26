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
