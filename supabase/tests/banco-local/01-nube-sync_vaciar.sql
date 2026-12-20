CREATE OR REPLACE FUNCTION public.sync_vaciar()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare tid uuid := public.tenant_de(auth.uid());
begin
  if tid is null or public.nivel_de(auth.uid(), 'ajustes') < 4 then raise exception 'sin_permiso'; end if;
  update public.registros set borrado = true, v = v + 1, seq = nextval('public.registros_seq'), updated_at = now(), updated_by = auth.uid()
   where tenant_id = tid and not borrado and col in ('pacientes','lotes','movs','disp','aportes','comps','seg','cajas','cmovs','ctransf','cortesx','fichas','sellos','cupones','cuponUsos','membresias','insumos','imovs','cultivos','cultReg','m_altas','m_solic','m_turnos','m_hcs','tareas','staff','rhpriv','rhsol','rhliq');
  delete from public.solicitudes_publicas where tenant_id = tid;
  perform public._audit_srv(tid, auth.uid(), 'Empezar de cero', 'Se retiraron los datos operativos de la nube');
end $function$
;
