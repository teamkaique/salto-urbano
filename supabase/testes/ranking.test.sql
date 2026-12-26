\set QUIET on
create function t(n text, v boolean, d text default '') returns text language sql as $$ select case when v then 'ok    ' else 'FALHA ' end || n || case when d <> '' then ' — ' || d else '' end $$;
create function i(n int) returns text language sql as $$ select lpad(to_hex(n), 32, '0') $$; -- número secreto de mentira
grant execute on function t(text, boolean, text), i(int) to anon;
create function nega(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when insufficient_privilege then return true; end $$; grant execute on function nega(text) to anon;
set role anon;
select t('Ninguém de fora lê nem escreve direto nas tabelas', nega('select * from public.ranking_recordes') and nega('select * from public.ranking_jogadores') and nega('insert into public.ranking_jogadores (chave, nome) values (''\x00'', ''Zé'')') and nega('delete from public.ranking_recordes') and nega('update public.ranking_recordes set pontos = 1'));
select t('Limpeza e filtro de nome também não são chamados de fora', nega('select public.ranking_limpar()') and nega('select public.ranking_nome(''Ana'')'));
select t('Primeiro envio cria o jogador e grava', ranking_enviar(i(1), ' Ana   Lu ', '[{"f":1,"d":1,"s":5000,"t":6000,"c":7},{"f":17,"d":0,"s":30900,"t":15130,"c":9}]') = '{"ok":true,"n":2}');
-- quem escreve e quem lê vão em comandos separados: a leitura enxerga o banco como estava no começo do comando
select ranking_enviar(i(1), 'Ana Lu', '[{"f":1,"d":1,"s":4000,"t":3000,"c":7}]')->>'n' as n \gset
select t('Resultado pior não troca o melhor', :n = 0 and ranking_ler(1, 1, i(1))->'eu' = '[1,5000,6000,7,"Ana Lu"]', ranking_ler(1, 1, i(1))::text);
select ranking_enviar(i(1), 'Ana Lu', '[{"f":1,"d":1,"s":5500,"t":6100,"c":8}]')->>'n' as a \gset
select ranking_enviar(i(1), 'Ana Lu', '[{"f":1,"d":1,"s":5500,"t":5900,"c":8}]')->>'n' as b \gset
select t('Resultado melhor troca, e mesmo ponto com menos tempo também', :a = 1 and :b = 1 and ranking_ler(1, 1, i(1))->'eu' = '[1,5500,5900,8,"Ana Lu"]');
select ranking_enviar(i(1), 'Ana Lu', '[{"f":2,"d":1,"s":100,"t":6000,"c":1},{"f":2,"d":1,"s":900,"t":7000,"c":1}]')->>'n' as n \gset
select t('A mesma fase duas vezes na lista fica com a melhor', :n = 1 and ranking_ler(2, 1, i(1))#>>'{eu,1}' = '900');
select t('Fase, dificuldade, tempo e pontos impossíveis não entram', ranking_enviar(i(2), 'Beto', '[{"f":0,"d":1,"s":100,"t":6000},{"f":100,"d":1,"s":100,"t":6000},{"f":1,"d":3,"s":100,"t":6000},{"f":1,"d":-1,"s":100,"t":6000},{"f":1,"d":1,"s":100,"t":100},{"f":1,"d":1,"s":100,"t":999999},{"f":1,"d":1,"s":1500000,"t":6000},{"f":1,"d":1,"s":-5,"t":6000},{"f":1,"d":1,"t":6000}]') = '{"ok":true,"n":0}');
select t('Fase 99 entra', ranking_enviar(i(2), 'Beto', '[{"f":99,"d":2,"s":100,"t":6000}]')->>'n' = '1');
select t('Lista torta devolve erro, sem derrubar', ranking_enviar(i(2), 'Beto', '[{"f":"x","d":1,"s":1,"t":6000}]')->>'erro' = 'dados' and ranking_enviar(i(2), 'Beto', '{"f":1}')->>'erro' = 'dados' and ranking_enviar(i(2), 'Beto', '[{"f":1,"d":1,"s":99999999999999,"t":6000}]')->>'erro' = 'dados' and ranking_enviar(i(2), 'Beto', (select jsonb_agg(1) from generate_series(1, 61)))->>'erro' = 'dados' and ranking_enviar(i(2), 'Beto', null)->>'erro' = 'dados');
select t('Número secreto fora do formato não passa', ranking_enviar('abc', 'Beto')->>'erro' = 'id' and ranking_enviar(null, 'Beto')->>'erro' = 'id' and ranking_enviar(i(2) || E'\n', 'Beto')->>'erro' = 'id' and ranking_sair('x')->>'erro' = 'id' and ranking_ler(1, 1, 'x')->'eu' = 'null');
select t('Apelidos comuns passam', bool_and(ranking_enviar(i(3), n)->>'ok' = 'true'), string_agg(n, ', ')) from unnest(array['Zé', 'João 10', 'Computador', 'Disputa', 'Carolina', 'Kaique_S', 'Ana-Lú', 'Cuca', 'Rolando', 'Cristiano', 'Poraquê']) n;
select t('Palavrão, disfarce, curto, comprido, código e vazio não passam', bool_and(ranking_enviar(i(3), n)->>'erro' = 'nome'), string_agg(coalesce(n, 'nulo'), ', ') filter (where ranking_enviar(i(3), n)->>'erro' is distinct from 'nome')) from unnest(array['caralho', 'C4r4lh0', 'p u t a', 'puta braba', 'Poooorra', 'v1ad0', 'cu', 'BUC3TA', 'A', 'nome comprido demais', '<b>oi</b>', '', '   ', '...', E'a\u202Eb', '😀😀', null]) n;
select t('Freio: 30 envios por hora por jogador', (select count(*) filter (where ranking_enviar(i(4), 'Caio')->>'ok' = 'true') from generate_series(1, 40)) = 30 and ranking_enviar(i(4), 'Caio')->>'erro' = 'calma' and ranking_enviar(i(5), 'Duda')->>'ok' = 'true');
reset role; update ranking_jogadores set janela = now() - interval '61 minutes' where nome = 'Caio'; set role anon; select t('Depois de uma hora o freio solta', ranking_enviar(i(4), 'Caio')->>'ok' = 'true');
reset role; delete from ranking_jogadores;
insert into ranking_jogadores (chave, nome, criado, janela) select sha256(convert_to(i(g), 'UTF8')), 'J' || g, now() - interval '2 days', now() - interval '2 days' from generate_series(1, 1500) g; insert into ranking_recordes select j.id, 3, 1, 1000 + (substr(j.nome, 2)::int / 2) * 10, 6000, 3, now() + substr(j.nome, 2)::int * interval '1 ms' from ranking_jogadores j; analyze;
set role anon;
select t('Vinte primeiros, na ordem, e o lugar certo de quem está longe', jsonb_array_length(r->'l') = 20 and r#>>'{l,0,0}' = 'J1500' and r#>>'{l,1,0}' = 'J1498' and r#>>'{l,2,0}' = 'J1499' and r->>'t' = '1500' and r#>>'{eu,0}' = '1400', (r->'eu')::text) from ranking_ler(3, 1, i(100)) r;
select t('O lugar de quem está entre os vinte é a linha dele, mesmo empatado', bool_and((r#>>'{eu,4}') = r#>>array['l', ((r#>>'{eu,0}')::int - 1)::text, '0']), string_agg(r#>>'{eu,0}', ',')) from generate_series(1485, 1500) g, lateral ranking_ler(3, 1, i(g)) r where (r#>>'{eu,0}')::int <= 20;
select t('A leitura não devolve o número secreto nem o resumo dele', ranking_ler(3, 1, i(1500))::text !~ '[0-9a-f]{32}', length(ranking_ler(3, 1, i(1500))::text) || ' bytes a resposta inteira');
select t('Lista vazia e sem número secreto', ranking_ler(50, 0) = '{"l":[],"t":0,"eu":null}');
reset role; select ranking_limpar(); select t('Limpeza deixa os 1000 primeiros e tira quem ficou sem recorde', (select count(*) from ranking_recordes) = 1000 and (select count(*) from ranking_jogadores) = 1000 and (select min(pontos) from ranking_recordes) = 1000 + 250 * 10, (select min(pontos)::text from ranking_recordes));
insert into ranking_jogadores (chave, nome) select sha256(convert_to(i(g), 'UTF8')), 'N' || g from generate_series(3001, 3500) g; set role anon; select t('Freio geral: 500 jogadores novos por hora, sem travar os antigos', ranking_enviar(i(9000), 'Novo')->>'erro' = 'cheio' and ranking_enviar(i(1500), 'J1500')->>'ok' = 'true');
select ranking_sair(i(1500))->>'ok' as n \gset
select t('Sair apaga o nome e os recordes', :'n' = 'true' and ranking_ler(3, 1, i(1500))->'eu' = 'null' and ranking_ler(3, 1)#>>'{l,0,0}' = 'J1498');
reset role; select t('Os dois só guardam o resumo do número', not exists (select 1 from ranking_jogadores where length(chave) <> 32));
insert into ranking_recordes select j.id, f, d, 2000 + j.id % 900, 6000, 3, now() from ranking_jogadores j, generate_series(1, 18) f, generate_series(0, 2) d where j.criado < now() - interval '1 day' on conflict do nothing; analyze; 
select 'medida ' || (select count(*) from ranking_recordes) || ' recordes ocupam ' || pg_size_pretty(pg_total_relation_size('ranking_recordes') + pg_total_relation_size('ranking_jogadores'));
do $$ declare a timestamptz := clock_timestamp(); begin for g in 1..200 loop perform public.ranking_ler(3, 1, i(700)); end loop; raise notice 'medida leitura: % ms', round(extract(epoch from clock_timestamp() - a)::numeric * 1000 / 200, 2); end $$;
