CREATE OR REPLACE FUNCTION public.puede(p_user uuid, p_col text, p_modo text, p_min integer DEFAULT NULL::integer)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c public.colecciones; mods text[]; x text; need int; ok boolean := false; rl text;
begin
  select * into c from public.colecciones where col = p_col;
  if not found then return false; end if;
  select rol into rl from public.miembros where user_id = p_user and activo;
  if rl is null then return false; end if;
  if p_modo = 'r' then mods := c.lectura; need := 1; else mods := c.escritura; need := coalesce(p_min, 2); end if;
  foreach x in array mods loop
    if x = '*' then
      if p_modo = 'r' or need <= 2 then return true; end if;
      if rl in ('admin','supervisor') then return true; end if;
    elsif public.nivel_de(p_user, x) >= need then
      return true;
    end if;
  end loop;
  return ok;
end $function$
;
