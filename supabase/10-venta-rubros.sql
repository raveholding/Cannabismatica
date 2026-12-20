-- =====================================================================================
-- 10 · Venta de otros rubros (parafernalia) · 2026-12-19
-- Aditivo e idempotente. Correr en el SQL Editor con el contenido pegado (lo aprueba el dueño; NO se aplicó todavía).
-- Por qué: «El que dispensa puede vender parafernalia también». Quien dispensa (Dispensa «operar», p. ej. el rol
-- operador, con Caja en blanco) tiene que poder cobrar la venta. Hoy la caja (cmovs) sólo la escriben Caja/Cierre;
-- la dispensa no escribe en la caja: guarda la donación en «aportes» y la caja la toma sola. La venta hace lo mismo:
--   · Colección nueva «ventas»: la escriben Dispensa y Caja (como «aportes»); la leen Dispensa, Caja, Cierre, Cajas
--     cerradas, Dashboard y Donaciones. No se borran (sin_borrar). La caja abierta del equipo la toma sola.
--   · Cambiar una venta ya guardada (anularla, cambiar importes, medio o productos) exige nivel «edit» en Caja.
--     Se permite sin ese nivel sólo agregar la marca «rech» (stock rechazado por el servidor) que pone el sistema.
--   · Quien dispensa puede LEER el catálogo de venta (irubros e insumos): se suma «dispensaciones» a su lectura.
--     No cambia quién los escribe (Inventario).
--   · «Empezar de cero» (las dos variantes) también retira «ventas».
--   · venta_rubros_ok(): el sistema la consulta para saber que esta actualización está instalada.
-- El stock de los productos ya se controla hoy en «movs» (clave VTA:<producto>, no puede quedar negativo).
-- No modifica permisos de los roles ni datos existentes.
-- =====================================================================================

insert into public.colecciones (col, lectura, escritura, solo_agregar, congela_cerradas, sin_borrar) values
 ('ventas', array['dispensaciones','caja','cierre','cerradas','dashboard','aportes'], array['dispensaciones','caja'], false, false, true)
on conflict (col) do update set lectura = excluded.lectura, escritura = excluded.escritura,
  solo_agregar = excluded.solo_agregar, congela_cerradas = excluded.congela_cerradas, sin_borrar = excluded.sin_borrar;

update public.colecciones set lectura = lectura || array['dispensaciones']
 where col in ('irubros','insumos') and not ('dispensaciones' = any(lectura));

-- sync_push: cambiar una venta existente (salvo la marca «rech») exige Caja «edit». Se agrega una línea; idempotente.
do $$
declare def text; ancla text := 'if cl not in (''pacientes'',''cfg'',''ong'',''m_pub'',''m_draft'') and coalesce(d->>''id'', '''') <> rid then raise exception ''id_no_coincide''; end if;';
begin
  def := pg_get_functiondef('public.sync_push(jsonb)'::regprocedure);
  if position('ventas_solo_caja' in def) = 0 then
    if position(ancla in def) = 0 then raise exception 'sync_push no tiene la forma esperada: no se modificó'; end if;
    def := replace(def, ancla, ancla || E'\n      if cl = ''ventas'' and old.col is not null and not old.borrado and (old.data - ''rech'') is distinct from (d - ''rech'') and public.nivel_de(uid, ''caja'') < 3 then raise exception ''sin_permiso''; end if; -- ventas_solo_caja');
    execute def;
  end if;
end $$;

-- «Empezar de cero»: suma «ventas» a la lista de colecciones que se retiran (las dos variantes). Idempotente.
do $$
declare f text; def text;
begin
  foreach f in array array['public.sync_vaciar()', 'public.sync_vaciar_conservar()'] loop
    def := pg_get_functiondef(f::regprocedure);
    if position('''ventas''' in def) = 0 then
      if position('''rhpriv'',''rhsol'',''rhliq''' in def) = 0 then raise exception '% no tiene la forma esperada: no se modificó', f; end if;
      def := replace(def, '''rhpriv'',''rhsol'',''rhliq''', '''rhpriv'',''rhsol'',''rhliq'',''ventas''');
      execute def;
    end if;
  end loop;
end $$;

create or replace function public.venta_rubros_ok() returns boolean language sql stable set search_path = public as $$ select true $$;
revoke all on function public.venta_rubros_ok() from public;
grant execute on function public.venta_rubros_ok() to authenticated;
