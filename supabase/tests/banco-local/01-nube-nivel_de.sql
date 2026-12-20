CREATE OR REPLACE FUNCTION public.nivel_de(p_user uuid, p_mod text)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case when m.rol = 'admin' then 4
    else coalesce(array_position(array['','ver','oper','edit','admin'], t.perms->m.rol->>p_mod) - 1, 0) end
  from public.miembros m join public.tenants t on t.id = m.tenant_id
  where m.user_id = p_user and m.activo;
$function$
;
