CREATE OR REPLACE FUNCTION public.sync_vaciar_conservar()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare tid uuid := public.tenant_de(auth.uid());
  cols text[] := array['lotes','movs','disp','aportes','comps','cajas','cmovs','ctransf','cortesx','fichas','sellos','cupones','cuponUsos','membresias','insumos','imovs','cultivos','cultReg','m_altas','m_solic','m_turnos','tareas','staff','rhpriv','rhsol','rhliq'];
  n_resp int; n_ret int; n_pac int; n_docs int; n_seg int; n_sol int; motivo text;
begin
  if tid is null or public.nivel_de(auth.uid(), 'ajustes') < 4 then raise exception 'sin_permiso'; end if;
  motivo := 'Empezar de cero conservando pacientes · ' || to_char(now() at time zone 'America/Argentina/Salta', 'YYYY-MM-DD HH24:MI');
  insert into public.respaldo_registros (motivo, tenant_id, col, id, data, v, borrado)
    select motivo, tenant_id, col, id, data, v, borrado from public.registros
     where tenant_id = tid and not borrado and col = any(cols);
  get diagnostics n_resp = row_count;
  update public.registros set borrado = true, v = v + 1, seq = nextval('public.registros_seq'), updated_at = now(), updated_by = auth.uid()
   where tenant_id = tid and not borrado and col = any(cols);
  get diagnostics n_ret = row_count;
  delete from public.solicitudes_publicas where tenant_id = tid and (estado = 'procesada' or tipo <> 'hc');
  get diagnostics n_sol = row_count;
  select count(*) into n_pac from public.registros where tenant_id = tid and col = 'pacientes' and not borrado;
  select count(*) into n_docs from public.registros where tenant_id = tid and col = 'legDocs' and not borrado;
  select count(*) into n_seg from public.registros where tenant_id = tid and col = 'seg' and not borrado;
  perform public._audit_srv(tid, auth.uid(), 'Empezar de cero (conservando pacientes)',
    n_ret || ' registros retirados (respaldo en el servidor) · quedan ' || n_pac || ' pacientes, ' || n_docs || ' documentos y ' || n_seg || ' seguimientos');
  return jsonb_build_object('ok', true, 'retirados', n_ret, 'respaldados', n_resp, 'solicitudes', n_sol, 'pacientes', n_pac, 'docs', n_docs, 'seg', n_seg);
end $function$
;
