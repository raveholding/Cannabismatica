-- Permisos de lotes (banco local, datos ficticios): correr después de 11-lotes-permisos.sql
do $$
declare t uuid := gen_random_uuid(); adm uuid := gen_random_uuid(); ope uuid := gen_random_uuid(); x jsonb;
begin
  insert into auth.users values (adm), (ope);
  insert into public.tenants (id, nombre, perms) values (t, 'ONG lotes', '{"operador":{"dispensaciones":"oper","trazabilidad":"","inventario":"ver","cultivo":"oper"}}');
  insert into public.miembros values (adm, t, 'Admin', 'a2@x', 'admin', true, false, now()), (ope, t, 'Ope', 'o2@x', 'operador', true, false, now());
  perform set_config('request.jwt.claims', json_build_object('sub', adm)::text, true);
  x := public.sync_push('[{"col":"lotes","id":"L1","data":{"id":"L1","nombre":"A","unidad":"g"}},{"col":"movs","id":"M1","data":{"id":"M1","lote":"L1","tipo":"ingreso","cant":30}}]');
  raise notice '% administrador crea el lote y su stock', case when (x->0->>'ok')::bool and (x->1->>'ok')::bool then 'ok   ' else 'FALLA' end;
  perform set_config('request.jwt.claims', json_build_object('sub', ope)::text, true);
  x := public.sync_push('[{"col":"lotes","id":"L2","data":{"id":"L2","nombre":"B"}},{"col":"lotes","id":"L1","data":{"id":"L1","nombre":"OTRO","unidad":"g"}},{"col":"movs","id":"M2","data":{"id":"M2","lote":"L1","tipo":"ingreso","cant":5}},{"col":"movs","id":"M3","data":{"id":"M3","lote":"L1","tipo":"ajuste","cant":-5}},{"col":"movs","id":"M4","data":{"id":"M4","lote":"L1","tipo":"dispensacion","cant":-2}},{"col":"movs","id":"M5","data":{"id":"M5","lote":"L1","tipo":"anulacion","cant":2}},{"col":"lotes","id":"L1","data":{"id":"L1","nombre":"A","unidad":"g","codigo":"20"}}]');
  raise notice '% voluntario no crea lotes', case when x->0->>'err' = 'sin_permiso' then 'ok   ' else 'FALLA' end;
  raise notice '% voluntario no cambia lotes', case when x->1->>'err' = 'sin_permiso' then 'ok   ' else 'FALLA' end;
  raise notice '% voluntario no ingresa ni ajusta stock', case when x->2->>'err' = 'sin_permiso' and x->3->>'err' = 'sin_permiso' then 'ok   ' else 'FALLA' end;
  raise notice '% voluntario sigue dispensando y anulando', case when (x->4->>'ok')::bool and (x->5->>'ok')::bool then 'ok   ' else 'FALLA' end;
  raise notice '% el código de barras para imprimir la etiqueta se guarda', case when (x->6->>'ok')::bool then 'ok   ' else 'FALLA' end;
  raise exception 'fin de la prueba (se deshace todo)';
end $$;
