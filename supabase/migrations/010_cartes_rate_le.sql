-- Tremplin FLE — 010 : cartes ratées puis réussies le même jour
-- Une carte « à revoir » revient le jour même. Si l’élève la réussit ensuite le même jour, elle
-- revient encore le lendemain, au lieu de monter en boîte 2 (retour dans 3 jours) : la réussite
-- juste après avoir vu la réponse ne prouve pas que le mot est retenu. Pour le savoir, l’état
-- d’un mot garde le jour de son dernier échec (« rateLe »), effacé à la réussite suivante.

-- État d’un thème : { "le stage": { "boite": 1, "revoir": "2026-12-19", "echecs": 1, "rateLe": "2026-12-18" }, … }
create or replace function public.cartes_valides(etat jsonb)
returns boolean language plpgsql immutable as $$
declare
  mot text;
  v jsonb;
begin
  if etat is null or jsonb_typeof(etat) <> 'object' or length(etat::text) > 20000 then return false; end if;
  if (select count(*) from jsonb_object_keys(etat)) > 100 then return false; end if;
  for mot, v in select * from jsonb_each(etat) loop
    if char_length(mot) not between 1 and 100 or jsonb_typeof(v) <> 'object' then return false; end if;
    if not (v ? 'boite' and v ? 'revoir') then return false; end if;
    if exists (select 1 from jsonb_object_keys(v) c where c not in ('boite', 'revoir', 'echecs', 'rateLe')) then return false; end if;
    if jsonb_typeof(v -> 'boite') <> 'number' or (v ->> 'boite') !~ '^[1-5]$' then return false; end if;
    if jsonb_typeof(v -> 'revoir') <> 'string' or (v ->> 'revoir') !~ '^\d{4}-\d{2}-\d{2}$' then return false; end if;
    if v ? 'echecs' and (jsonb_typeof(v -> 'echecs') <> 'number' or (v ->> 'echecs') !~ '^\d{1,4}$') then return false; end if;
    if v ? 'rateLe' and (jsonb_typeof(v -> 'rateLe') <> 'string' or (v ->> 'rateLe') !~ '^\d{4}-\d{2}-\d{2}$') then return false; end if;
    -- Une date qui n’existe pas (30 février) est refusée.
    perform make_date(substr(v ->> 'revoir', 1, 4)::int, substr(v ->> 'revoir', 6, 2)::int, substr(v ->> 'revoir', 9, 2)::int);
    if v ? 'rateLe' then
      perform make_date(substr(v ->> 'rateLe', 1, 4)::int, substr(v ->> 'rateLe', 6, 2)::int, substr(v ->> 'rateLe', 9, 2)::int);
    end if;
  end loop;
  return true;
exception when others then
  return false;
end $$;
