CREATE OR REPLACE FUNCTION public.tenant_de(p_user uuid)
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select tenant_id from public.miembros where user_id = p_user and activo;
$function$
;
