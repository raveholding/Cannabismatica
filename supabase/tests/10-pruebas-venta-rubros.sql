-- Prueba de 10-venta-rubros.sql con un operador (Dispensa «operar», Caja en blanco), como los 8 operadores reales.
create temp table r (n serial, prueba text, ok boolean, det text);
do $$
declare t uuid := gen_random_uuid(); adm uuid := gen_random_uuid(); ope uuid := gen_random_uuid(); x jsonb; ok boolean;
  venta jsonb := jsonb_build_object('id','VT-1000001','total',850000,'medio','efectivo','estado','registrada','items',jsonb_build_array(jsonb_build_object('ins','IN-9','cant',1,'sub',850000)));
begin
  insert into auth.users values (adm), (ope);
  insert into public.tenants (id, nombre, perms) values (t, 'ONG prueba', '{"operador":{"dispensaciones":"oper","caja":"","inventario":"ver","dashboard":""},"supervisor":{"dispensaciones":"admin","caja":"admin","inventario":"admin"}}');
  insert into public.miembros values (adm, t, 'Admin', 'a@x', 'admin', true, false, now()), (ope, t, 'Operador', 'o@x', 'operador', true, false, now());
  perform set_config('request.jwt.claims', json_build_object('sub', ope)::text, true);
  -- hoy (antes): el operador no puede escribir el ingreso de caja
  x := public.sync_push(jsonb_build_array(jsonb_build_object('col','cmovs','id','CM-1','data',jsonb_build_object('id','CM-1','tipo','ingreso','cent',100))));
  insert into r (prueba, ok, det) values ('el operador no escribe cmovs (cómo está hoy en la nube)', x->0->>'err' like '%sin_permiso%', x::text);
  if to_regprocedure('public.venta_rubros_ok()') is null then
    x := public.sync_push(jsonb_build_array(jsonb_build_object('col','ventas','id','VT-1000001','data',venta)));
    insert into r (prueba, ok, det) values ('sin la actualización, «ventas» no existe', x->0->>'err' like '%coleccion_invalida%', x::text);
    return;
  end if;
  x := public.sync_push(jsonb_build_array(jsonb_build_object('col','ventas','id','VT-1000001','data',venta)));
  insert into r (prueba, ok, det) values ('el operador registra la venta', (x->0->>'ok')::boolean, x::text);
  x := public.sync_push(jsonb_build_array(jsonb_build_object('col','movs','id','MV-1000001','data',jsonb_build_object('id','MV-1000001','lote','VTA:IN-9','cant',-1,'ref','VT-1000001'))));
  insert into r (prueba, ok, det) values ('sin stock en el servidor, la baja de stock se rechaza', x->0->>'err' like '%stock_negativo%', x::text);
  x := public.sync_push(jsonb_build_array(jsonb_build_object('col','ventas','id','VT-1000001','data',venta || '{"rech":["IN-9"]}')));
  insert into r (prueba, ok, det) values ('el operador puede marcar «stock rechazado» (rech)', (x->0->>'ok')::boolean, x::text);
  x := public.sync_push(jsonb_build_array(jsonb_build_object('col','ventas','id','VT-1000001','data',venta || '{"rech":["IN-9"],"estado":"anulada"}')));
  insert into r (prueba, ok, det) values ('el operador NO puede anular (hace falta Caja «edit»)', x->0->>'err' like '%sin_permiso%', x::text);
  x := public.sync_push(jsonb_build_array(jsonb_build_object('col','ventas','id','VT-1000001','data',venta || '{"rech":["IN-9"],"total":1}')));
  insert into r (prueba, ok, det) values ('el operador NO puede cambiar el importe', x->0->>'err' like '%sin_permiso%', x::text);
  x := public.sync_push(jsonb_build_array(jsonb_build_object('col','ventas','id','VT-1000001','del',true)));
  insert into r (prueba, ok, det) values ('las ventas no se borran', coalesce(x->0->>'err','') <> '' , x::text);
  x := public.sync_push(jsonb_build_array(jsonb_build_object('col','cmovs','id','CM-2','data',jsonb_build_object('id','CM-2','tipo','egreso','cent',100))));
  insert into r (prueba, ok, det) values ('el operador sigue sin escribir la caja (cmovs)', x->0->>'err' like '%sin_permiso%', x::text);
  select public.puede(ope, 'insumos', 'r') and public.puede(ope, 'irubros', 'r') into ok;
  insert into r (prueba, ok, det) values ('el operador lee el catálogo de venta', ok, '');
  select not public.puede(ope, 'insumos', 'w') into ok;
  insert into r (prueba, ok, det) values ('el operador no escribe el catálogo', ok, '');
  perform set_config('request.jwt.claims', json_build_object('sub', adm)::text, true);
  x := public.sync_push(jsonb_build_array(jsonb_build_object('col','ventas','id','VT-1000001','data',venta || '{"rech":["IN-9"],"estado":"anulada"}')));
  insert into r (prueba, ok, det) values ('la administración (Caja) sí anula', (x->0->>'ok')::boolean, x::text);
  x := public.sync_push(jsonb_build_array(jsonb_build_object('col','aportes','id','A-1','data',jsonb_build_object('id','A-1','cent',5))));
  insert into r (prueba, ok, det) values ('lo demás de sync_push sigue igual (aportes)', (x->0->>'ok')::boolean, x::text);
  perform public.sync_vaciar();
  select count(*) = 0 into ok from public.registros where tenant_id = t and col = 'ventas' and not borrado;
  insert into r (prueba, ok, det) values ('«Empezar de cero» retira las ventas', ok, '');
  select public.venta_rubros_ok() into ok;
  insert into r (prueba, ok, det) values ('venta_rubros_ok() responde', ok, '');
end $$;
select n, case when ok then 'ok' else 'FALLA' end res, prueba, case when ok then '' else det end det from r order by n;
