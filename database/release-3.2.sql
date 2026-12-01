-- DescoTech 3.2: ejecutar solamente al autorizar publicación. No borra pedidos.
begin;
create table public.service_catalog(device text not null check(char_length(device) between 2 and 80),service text not null check(char_length(service) between 2 and 120),price integer check(price between 0 and 200000),fixed boolean not null default false,active boolean not null default true,primary key(device,service));
alter table public.service_catalog enable row level security;
revoke all on public.service_catalog from public,anon,authenticated;
grant select on public.service_catalog to anon,authenticated;
grant insert,update on public.service_catalog to authenticated;
create policy catalog_read on public.service_catalog for select to anon,authenticated using(active or (select auth.uid()) in (select user_id from public.admin_users where active));
-- anon does not have access to admin_users: separate policies to avoid evaluating its permissions.
drop policy catalog_read on public.service_catalog;
create policy catalog_public_read on public.service_catalog for select to anon using(active);
create policy catalog_auth_read on public.service_catalog for select to authenticated using(active or (select public.is_descotech_admin()));
create policy catalog_admin_insert on public.service_catalog for insert to authenticated with check((select public.is_descotech_admin()));
create policy catalog_admin_update on public.service_catalog for update to authenticated using((select public.is_descotech_admin())) with check((select public.is_descotech_admin()));
insert into public.service_catalog(device,service,price,fixed,active) values
('PS4 FAT','Mantenimiento de consola',650,true,true),
('PS4 FAT','Temperatura / ventilación',650,true,true),
('PS4 FAT','Ajustes básicos de consola',500,false,true),
('PS4 Slim','Mantenimiento de consola',600,true,true),
('PS4 Slim','Temperatura / ventilación',600,true,true),
('PS4 Slim','Ajustes básicos de consola',500,false,true),
('PS4 Pro','Mantenimiento de consola',800,true,true),
('PS4 Pro','Temperatura / ventilación',800,true,true),
('PS4 Pro','Ajustes básicos de consola',500,false,true),
('Xbox One S','Mantenimiento de consola',600,true,true),
('Xbox One S','Temperatura / ventilación',600,true,true),
('Xbox One S','Ajustes básicos de consola',500,false,true),
('Xbox One X','Mantenimiento de consola',700,true,true),
('Xbox One X','Temperatura / ventilación',700,true,true),
('Xbox One X','Ajustes básicos de consola',500,false,true),
('Xbox Series S','Mantenimiento de consola',650,true,true),
('Xbox Series S','Temperatura / ventilación',650,true,true),
('Xbox Series S','Ajustes básicos de consola',500,false,true),
('Xbox Series X','Mantenimiento de consola',800,true,true),
('Xbox Series X','Temperatura / ventilación',800,true,true),
('Xbox Series X','Ajustes básicos de consola',500,false,true),
('PC','Mantenimiento / limpieza',500,false,true),
('Laptop','Mantenimiento / limpieza',600,false,true),
('Nuevo equipo','Mantenimiento / limpieza',500,false,true),
('PC','Windows / formateo / configuración',500,false,true),
('Laptop','Windows / formateo / configuración',500,false,true),
('Nuevo equipo','Windows / formateo / configuración',500,false,true),
('PC','Instalación de Office / Microsoft 365',350,false,true),
('Laptop','Instalación de Office / Microsoft 365',350,false,true),
('Nuevo equipo','Instalación de Office / Microsoft 365',350,false,true),
('PC','Instalación de AutoCAD / software especializado',650,false,true),
('Laptop','Instalación de AutoCAD / software especializado',650,false,true),
('Nuevo equipo','Instalación de AutoCAD / software especializado',650,false,true),
('PC','Instalar SSD / RAM / GPU',500,false,true),
('Laptop','Instalar SSD / RAM / GPU',500,false,true),
('Nuevo equipo','Instalar SSD / RAM / GPU',500,false,true),
('PC','Clonar disco',500,false,true),
('Laptop','Clonar disco',550,false,true),
('Nuevo equipo','Clonar disco',500,false,true),
('PC','No inicia / falla de Windows',500,false,true),
('Laptop','No inicia / falla de Windows',550,false,true),
('Nuevo equipo','No inicia / falla de Windows',500,false,true),
('PC','Optimización gaming',500,false,true),
('Laptop','Optimización gaming',550,false,true),
('Nuevo equipo','Optimización gaming',500,false,true),
('PC','Ensamblaje completo de equipo',700,false,true),
('Nuevo equipo','Ensamblaje completo de equipo',700,false,true),
('PC','OBS / streaming',700,false,true),
('Laptop','OBS / streaming',700,false,true),
('Nuevo equipo','OBS / streaming',700,false,true),
('PC','Paquete PC Fresh',650,false,true),
('Nuevo equipo','Paquete PC Fresh',650,false,true),
('PC','Paquete Gamer Ready',1000,false,true),
('Nuevo equipo','Paquete Gamer Ready',1000,false,true),
('PC','Paquete Streamer Setup',700,false,true),
('Laptop','Paquete Streamer Setup',700,false,true),
('Nuevo equipo','Paquete Streamer Setup',700,false,true),
('PC','Asesoría de cómputo',500,false,true),
('PC','Asesoría de programación',500,false,true),
('Laptop','Asesoría de cómputo',500,false,true),
('Laptop','Asesoría de programación',500,false,true),
('Nuevo equipo','Cotización de componentes',500,false,true),
('Nuevo equipo','Investigación de componentes',500,false,true),
('Nuevo equipo','Validación de compatibilidad',500,false,true),
('Nuevo equipo','Asesoría de compra',500,false,true),
('Otra consola','Mantenimiento de consola',null,false,true),
('Otra consola','Ajustes básicos de consola',null,false,true);
create table public.agenda_blocks(day date primary key,reason text not null default 'No disponible' check(char_length(reason)<=150));
alter table public.agenda_blocks enable row level security;
revoke all on public.agenda_blocks from public,anon,authenticated;
grant select,insert,delete on public.agenda_blocks to authenticated;
grant update(reason) on public.agenda_blocks to authenticated;
create policy block_admin on public.agenda_blocks for all to authenticated using((select public.is_descotech_admin())) with check((select public.is_descotech_admin()));
create schema if not exists descotech_private;
revoke all on schema descotech_private from public,anon,authenticated;
create function descotech_private.is_holiday(d date) returns boolean language sql immutable set search_path=pg_catalog as $$
 select (extract(month from d),extract(day from d)) in ((1,1),(5,1),(9,16),(12,25))
 or (extract(isodow from d)=1 and ((extract(month from d)=2 and extract(day from d)<=7) or (extract(month from d) in (3,11) and extract(day from d) between 15 and 21)))
 or (extract(month from d)=10 and extract(day from d)=1 and mod(extract(year from d)::integer-2024,6)=0)
$$;
create function public.get_agenda(p_start date,p_end date) returns table(day date,remaining integer,blocked boolean) language plpgsql stable security definer set search_path=pg_catalog,public,descotech_private as $$
declare today date := (now() at time zone 'America/Mexico_City')::date;
begin
 if p_start is null or p_end is null or p_end<p_start or p_end-p_start>62 or p_start<today or p_end>today+365 then raise exception 'Rango inválido'; end if;
 return query select d::date,case when descotech_private.is_holiday(d::date) or b.day is not null or (d::date=today and (now() at time zone 'America/Mexico_City')::time>=time '19:00') then 0 else greatest(0,2-(select count(*)::integer from public.requests r where r.appointment_date=d::date)) end,descotech_private.is_holiday(d::date) or b.day is not null from generate_series(p_start::timestamp,p_end::timestamp,'1 day') d left join public.agenda_blocks b on b.day=d::date order by d;
end $$;
revoke all on function public.get_agenda(date,date) from public;
grant execute on function public.get_agenda(date,date) to anon,authenticated;
create function descotech_private.block_guard() returns trigger language plpgsql security invoker set search_path=pg_catalog as $$
begin
 perform pg_advisory_xact_lock(74219,(case when TG_OP='DELETE' then old.day else new.day end)-date '2000-01-01');
 if TG_OP='DELETE' then return old;end if;return new;
end $$;
revoke all on function descotech_private.block_guard() from public,anon,authenticated;
create trigger agenda_blocks_guard before insert or update or delete on public.agenda_blocks for each row execute function descotech_private.block_guard();
create index if not exists requests_appointment_date_idx on public.requests(appointment_date);
create function descotech_private.booking_guard() returns trigger language plpgsql security definer set search_path=pg_catalog,public,descotech_private as $$
declare current_local timestamp := now() at time zone 'America/Mexico_City'; p integer; f boolean; enabled boolean; s text; d text; tm time;
begin
 if new.appointment_date is null or new.appointment_date<current_local::date or new.appointment_date>current_local::date+365 then raise exception 'Fecha no disponible';end if;
 perform pg_advisory_xact_lock(74219,new.appointment_date-current_local::date + (current_local::date-date '2000-01-01'));
 if descotech_private.is_holiday(new.appointment_date) or exists(select 1 from public.agenda_blocks b where b.day=new.appointment_date) then raise exception 'Día bloqueado';end if;
 if (select count(*) from public.requests r where r.appointment_date=new.appointment_date)>=2 then raise exception 'Día sin cupos';end if;
 if new.appointment_time !~ '^(10|11|12|[1-7]):(00|30) (AM|PM)$' then raise exception 'Horario inválido'; end if;
 tm:=to_timestamp(new.appointment_time,'HH12:MI AM')::time;
 if tm<time '10:00' or tm>time '19:00' or (new.appointment_date=current_local::date and tm<=current_local::time) then raise exception 'Horario no disponible';end if;
 if exists(select 1 from public.requests r where r.appointment_date=new.appointment_date and r.appointment_time=new.appointment_time) then raise exception 'Horario ocupado';end if;
 d:=case new.device when 'PC de escritorio' then 'PC' when 'Ensamblaje de nuevo equipo' then 'Nuevo equipo' when 'Otra consola (cotización previa)' then 'Otra consola' else new.device end;
 s:=case new.service when 'Mantenimiento' then 'Mantenimiento / limpieza' when 'Diagnóstico' then 'No inicia / falla de Windows' when 'Rendimiento / temperatura' then 'Mantenimiento / limpieza' when 'Windows / software' then 'Windows / formateo / configuración' when 'Upgrade' then 'Instalar SSD / RAM / GPU' when 'Ensamblaje completo' then 'Ensamblaje completo de equipo' when 'PC a la medida' then 'Ensamblaje completo de equipo' when 'Temperatura / ventilación' then 'Temperatura / ventilación' else new.service end;
 if s='Mantenimiento / limpieza' and d in ('PS4 FAT','PS4 Slim','PS4 Pro','Xbox One S','Xbox One X','Xbox Series S','Xbox Series X','Otra consola') then s:='Mantenimiento de consola'; end if;
 select c.price,c.fixed,c.active into p,f,enabled from public.service_catalog c where c.device=d and c.service=new.service;
 if not found then select c.price,c.fixed,c.active into p,f,enabled from public.service_catalog c where c.device=d and c.service=s;else s:=new.service;end if;
 if enabled is distinct from true then raise exception 'Servicio no disponible';end if;
 new.device:=d;new.service:=s;new.service_value:=coalesce(p,0);new.estimate:=case when p is null then 'Sujeta a revisión' when f then '$'||p||' MXN' else 'Aprox. desde $'||p||' MXN' end;
 new.economic_priority:=case when coalesce(p,0)>=1000 then 'high' when coalesce(p,0)>=600 then 'medium' else 'low' end;
 return new;
end $$;
revoke all on function descotech_private.booking_guard() from public,anon,authenticated;
create trigger requests_booking_guard before insert on public.requests for each row execute function descotech_private.booking_guard();
-- Lista pública de horas ocupadas, sin datos personales.
create function public.get_day_slots(p_day date) returns table(slot text) language sql stable security definer set search_path=pg_catalog,public as $$
 select r.appointment_time from public.requests r where r.appointment_date=p_day and r.appointment_time ~ '^(10|11|12|[1-7]):(00|30) (AM|PM)$' and p_day between (now() at time zone 'America/Mexico_City')::date and (now() at time zone 'America/Mexico_City')::date+365
$$;
revoke all on function public.get_day_slots(date) from public;
grant execute on function public.get_day_slots(date) to anon,authenticated;
commit;
