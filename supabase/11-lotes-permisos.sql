-- 2026-12-30 · Crear o cambiar lotes y cargar ingresos o ajustes de stock exige «Operar» en Trazabilidad o en Inventario.
-- Antes alcanzaba con poder dispensar. Dispensar, vender y anular siguen igual. Idempotente; no toca datos.
do $$
declare f text := pg_get_functiondef('public.sync_push(jsonb)'::regprocedure); ancla text := '      if cl = ''movs'' and old.col is null then'; n int;
begin
  if position('lotes_con_permiso' in f) > 0 then return; end if;
  n := (length(f) - length(replace(f, ancla, ''))) / length(ancla);
  if n <> 1 then raise exception 'sync_push distinta de la esperada (%): no se cambió nada', n; end if;
  execute replace(f, ancla,
'      if coalesce(public.nivel_de(uid, ''trazabilidad''), 0) < 2 and coalesce(public.nivel_de(uid, ''inventario''), 0) < 2
        and ((cl = ''lotes'' and (old.col is null or (old.data - ''codigo'') is distinct from (d - ''codigo'')))
          or (cl = ''movs'' and old.col is null and coalesce(d->>''tipo'', '''') in (''ingreso'', ''ajuste''))) then raise exception ''sin_permiso''; end if; -- lotes_con_permiso
' || ancla);
end $$;
