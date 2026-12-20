CREATE OR REPLACE FUNCTION public.sync_push(p_cambios jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare uid uuid := auth.uid(); tid uuid := public.tenant_de(auth.uid()); c jsonb; cdef public.colecciones;
  cl text; rid text; d jsonb; old public.registros; res jsonb := '[]'::jsonb; actual numeric; cant numeric; lote text; nuevo_v int; nseq bigint; borrar boolean;
begin
  if tid is null then raise exception 'sin_acceso'; end if;
  if jsonb_typeof(p_cambios) <> 'array' or jsonb_array_length(p_cambios) > 300 then raise exception 'lote_invalido'; end if;
  for c in select * from jsonb_array_elements(p_cambios) loop
    begin
      cl := c->>'col'; rid := c->>'id'; borrar := coalesce((c->>'del')::boolean, false); d := c->'data';
      select * into cdef from public.colecciones where col = cl;
      if not found then raise exception 'coleccion_invalida'; end if;
      if rid is null or length(rid) < 1 or length(rid) > 80 then raise exception 'id_invalido'; end if;
      if not public.puede(uid, cl, 'w', case when borrar then 3 when cl in ('planes','promos') then 4 else 2 end) then raise exception 'sin_permiso'; end if;
      select * into old from public.registros where tenant_id = tid and col = cl and id = rid for update;
      if borrar then
        if cdef.sin_borrar then raise exception 'no_se_borra'; end if;
        if found then
          update public.registros set borrado = true, v = v + 1, seq = nextval('public.registros_seq'), updated_at = now(), updated_by = uid where tenant_id = tid and col = cl and id = rid;
        end if;
        res := res || jsonb_build_object('col', cl, 'id', rid, 'ok', true);
        continue;
      end if;
      if d is null or jsonb_typeof(d) <> 'object' then raise exception 'dato_invalido'; end if;
      if length(d::text) > 400000 then raise exception 'registro_muy_grande'; end if;
      if cl = 'pacientes' and coalesce(d->>'dni', '') <> rid then raise exception 'id_no_coincide'; end if;
      if cl not in ('pacientes','cfg','ong','m_pub','m_draft') and coalesce(d->>'id', '') <> rid then raise exception 'id_no_coincide'; end if;
      if cl = 'aportes' and old.col is not null and not old.borrado and ((old.data->'cent') is distinct from (d->'cent') or (old.data->'medio') is distinct from (d->'medio') or (old.data->'pays') is distinct from (d->'pays') or (coalesce(old.data->>'estado', '') = 'quitada') <> (coalesce(d->>'estado', '') = 'quitada')) and not public.puede(uid, cl, 'w', 4) then raise exception 'sin_permiso'; end if; -- aportes_solo_admin
      if old.col is not null and cdef.solo_agregar and not old.borrado then
        if old.data = d then
          res := res || jsonb_build_object('col', cl, 'id', rid, 'ok', true, 'v', old.v, 'seq', old.seq); continue;
        end if;
        raise exception 'solo_agregar';
      end if;
      if old.col is not null and cdef.congela_cerradas and not old.borrado and old.data->>'estado' = 'cerrada' then
        if (old.data - 'notas') <> (d - 'notas') or jsonb_array_length(coalesce(d->'notas', '[]'::jsonb)) < jsonb_array_length(coalesce(old.data->'notas', '[]'::jsonb)) then
          raise exception 'caja_cerrada';
        end if;
      end if;
      if cl = 'movs' and old.col is null then
        lote := d->>'lote'; cant := (d->>'cant')::numeric;
        perform pg_advisory_xact_lock(hashtext(tid::text || coalesce(lote, '')));
        if cant < 0 then
          select coalesce(sum((r.data->>'cant')::numeric), 0) into actual from public.registros r
            where r.tenant_id = tid and r.col = 'movs' and not r.borrado and r.data->>'lote' = lote;
          if actual + cant < -0.0001 then raise exception 'stock_negativo'; end if;
        end if;
      end if;
      if cl = 'audit' then d := d || jsonb_build_object('uid', uid::text, 'srv', true); end if;
      nuevo_v := coalesce(old.v, 0) + 1; nseq := nextval('public.registros_seq');
      insert into public.registros (tenant_id, col, id, data, v, seq, updated_by, borrado)
      values (tid, cl, rid, d, nuevo_v, nseq, uid, false)
      on conflict (tenant_id, col, id) do update set data = excluded.data, v = excluded.v, seq = excluded.seq, updated_at = now(), updated_by = excluded.updated_by, borrado = false;
      res := res || jsonb_build_object('col', cl, 'id', rid, 'ok', true, 'v', nuevo_v, 'seq', nseq);
    exception when others then
      res := res || jsonb_build_object('col', cl, 'id', rid, 'ok', false, 'err', sqlerrm);
    end;
  end loop;
  return res;
end $function$

;
