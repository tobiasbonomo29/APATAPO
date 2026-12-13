-- Datos de DEMOSTRACIÓN para staging (no para producción). Todo es ficticio: nombres de
-- comercios, RUT, personas y marcas son inventados; las direcciones son calles reales de
-- Ñuñoa y Providencia con números al azar, para que el mapa se vea creíble.
--
-- Es idempotente: se puede correr varias veces. Las fechas son relativas a hoy en Chile.
-- Cómo aplicarlo: SQL editor de Supabase (staging) o la API de gestión. Nunca en producción.
--
-- Contenido:
--   * 12 comercios (11 aprobados, 1 pendiente para probar la aprobación) y sus premios.
--   * 16 personas de demostración (sin forma de iniciar sesión) que caminan en el desafío,
--     para que el progreso colectivo y el ranking de comunas tengan datos.
--   * Historial de la usuaria de prueba (celular +56 9 0000 0001): pasos de las últimas
--     semanas con racha, Patas, dos canjes validados y sus avisos.

begin;

-- Comercios ---------------------------------------------------------------------------
insert into public.comercios (id, nombre, rut, direccion, comuna, ubicacion, categoria, horario, estado) values
  ('a0000000-0000-0000-0000-000000000001', 'Café Brote', '76.412.833-8', 'Av. Irarrázaval 3150', 'Ñuñoa',
   extensions.st_setsrid(extensions.st_makepoint(-70.5975, -33.4569), 4326)::extensions.geography, 'cafe',
   '{"lun": [{"abre": "08:00", "cierra": "20:00"}], "mar": [{"abre": "08:00", "cierra": "20:00"}], "mie": [{"abre": "08:00", "cierra": "20:00"}], "jue": [{"abre": "08:00", "cierra": "20:00"}], "vie": [{"abre": "08:00", "cierra": "21:00"}], "sab": [{"abre": "09:00", "cierra": "20:00"}], "dom": [{"abre": "10:00", "cierra": "15:00"}]}', 'aprobado'),
  ('a0000000-0000-0000-0000-000000000002', 'Cocina Patagua', '77.105.264-9', 'Jorge Washington 260', 'Ñuñoa',
   extensions.st_setsrid(extensions.st_makepoint(-70.6012, -33.4541), 4326)::extensions.geography, 'comida',
   '{"lun": [{"abre": "12:00", "cierra": "16:00"}, {"abre": "19:00", "cierra": "23:00"}], "mar": [{"abre": "12:00", "cierra": "16:00"}, {"abre": "19:00", "cierra": "23:00"}], "mie": [{"abre": "12:00", "cierra": "16:00"}, {"abre": "19:00", "cierra": "23:00"}], "jue": [{"abre": "12:00", "cierra": "16:00"}, {"abre": "19:00", "cierra": "23:30"}], "vie": [{"abre": "12:00", "cierra": "00:30"}], "sab": [{"abre": "12:00", "cierra": "00:30"}], "dom": [{"abre": "12:00", "cierra": "17:00"}]}', 'aprobado'),
  ('a0000000-0000-0000-0000-000000000003', 'Estudio Respira', '76.938.120-1', 'Av. Providencia 2124', 'Providencia',
   extensions.st_setsrid(extensions.st_makepoint(-70.6109, -33.4263), 4326)::extensions.geography, 'bienestar',
   '{"lun": [{"abre": "07:00", "cierra": "21:00"}], "mar": [{"abre": "07:00", "cierra": "21:00"}], "mie": [{"abre": "07:00", "cierra": "21:00"}], "jue": [{"abre": "07:00", "cierra": "21:00"}], "vie": [{"abre": "07:00", "cierra": "20:00"}], "sab": [{"abre": "09:00", "cierra": "14:00"}], "dom": []}', 'aprobado'),
  ('a0000000-0000-0000-0000-000000000004', 'Tostaduría Lenga', '77.294.518-3', 'Dublé Almeyda 2810', 'Ñuñoa',
   extensions.st_setsrid(extensions.st_makepoint(-70.599, -33.458), 4326)::extensions.geography, 'cafe',
   '{"lun": [{"abre": "08:00", "cierra": "20:00"}], "mar": [{"abre": "08:00", "cierra": "20:00"}], "mie": [{"abre": "08:00", "cierra": "20:00"}], "jue": [{"abre": "08:00", "cierra": "20:00"}], "vie": [{"abre": "08:00", "cierra": "21:00"}], "sab": [{"abre": "09:00", "cierra": "20:00"}], "dom": [{"abre": "10:00", "cierra": "15:00"}]}', 'pendiente'),
  ('a0000000-0000-0000-0000-000000000005', 'Pan de Barrio', '76.551.207-7', 'Av. Italia 1180', 'Providencia',
   extensions.st_setsrid(extensions.st_makepoint(-70.6215, -33.444), 4326)::extensions.geography, 'cafe',
   '{"lun": [{"abre": "08:00", "cierra": "20:00"}], "mar": [{"abre": "08:00", "cierra": "20:00"}], "mie": [{"abre": "08:00", "cierra": "20:00"}], "jue": [{"abre": "08:00", "cierra": "20:00"}], "vie": [{"abre": "08:00", "cierra": "21:00"}], "sab": [{"abre": "09:00", "cierra": "20:00"}], "dom": [{"abre": "10:00", "cierra": "15:00"}]}', 'aprobado'),
  ('a0000000-0000-0000-0000-000000000006', 'Jugos Mandarina', '77.860.341-1', 'Los Leones 1020', 'Providencia',
   extensions.st_setsrid(extensions.st_makepoint(-70.605, -33.43), 4326)::extensions.geography, 'comida',
   '{"lun": [{"abre": "12:00", "cierra": "16:00"}, {"abre": "19:00", "cierra": "23:00"}], "mar": [{"abre": "12:00", "cierra": "16:00"}, {"abre": "19:00", "cierra": "23:00"}], "mie": [{"abre": "12:00", "cierra": "16:00"}, {"abre": "19:00", "cierra": "23:00"}], "jue": [{"abre": "12:00", "cierra": "16:00"}, {"abre": "19:00", "cierra": "23:30"}], "vie": [{"abre": "12:00", "cierra": "00:30"}], "sab": [{"abre": "12:00", "cierra": "00:30"}], "dom": [{"abre": "12:00", "cierra": "17:00"}]}', 'aprobado'),
  ('a0000000-0000-0000-0000-000000000007', 'Café Quillay', '76.204.986-4', 'Av. Pedro de Valdivia 1600', 'Providencia',
   extensions.st_setsrid(extensions.st_makepoint(-70.6085, -33.437), 4326)::extensions.geography, 'cafe',
   '{"lun": [{"abre": "08:00", "cierra": "20:00"}], "mar": [{"abre": "08:00", "cierra": "20:00"}], "mie": [{"abre": "08:00", "cierra": "20:00"}], "jue": [{"abre": "08:00", "cierra": "20:00"}], "vie": [{"abre": "08:00", "cierra": "21:00"}], "sab": [{"abre": "09:00", "cierra": "20:00"}], "dom": [{"abre": "10:00", "cierra": "15:00"}]}', 'aprobado'),
  ('a0000000-0000-0000-0000-000000000008', 'Bowl Verde', '77.631.592-3', 'Simón Bolívar 3400', 'Ñuñoa',
   extensions.st_setsrid(extensions.st_makepoint(-70.5905, -33.4505), 4326)::extensions.geography, 'comida',
   '{"lun": [{"abre": "12:00", "cierra": "16:00"}, {"abre": "19:00", "cierra": "23:00"}], "mar": [{"abre": "12:00", "cierra": "16:00"}, {"abre": "19:00", "cierra": "23:00"}], "mie": [{"abre": "12:00", "cierra": "16:00"}, {"abre": "19:00", "cierra": "23:00"}], "jue": [{"abre": "12:00", "cierra": "16:00"}, {"abre": "19:00", "cierra": "23:30"}], "vie": [{"abre": "12:00", "cierra": "00:30"}], "sab": [{"abre": "12:00", "cierra": "00:30"}], "dom": [{"abre": "12:00", "cierra": "17:00"}]}', 'aprobado'),
  ('a0000000-0000-0000-0000-000000000009', 'Pilates Andes', '76.779.834-2', 'Av. Ossa 220', 'Ñuñoa',
   extensions.st_setsrid(extensions.st_makepoint(-70.58, -33.453), 4326)::extensions.geography, 'bienestar',
   '{"lun": [{"abre": "07:00", "cierra": "21:00"}], "mar": [{"abre": "07:00", "cierra": "21:00"}], "mie": [{"abre": "07:00", "cierra": "21:00"}], "jue": [{"abre": "07:00", "cierra": "21:00"}], "vie": [{"abre": "07:00", "cierra": "20:00"}], "sab": [{"abre": "09:00", "cierra": "14:00"}], "dom": []}', 'aprobado'),
  ('a0000000-0000-0000-0000-000000000010', 'Heladería Nube', '77.048.216-K', 'Av. Manuel Montt 980', 'Providencia',
   extensions.st_setsrid(extensions.st_makepoint(-70.616, -33.433), 4326)::extensions.geography, 'comida',
   '{"lun": [{"abre": "12:00", "cierra": "16:00"}, {"abre": "19:00", "cierra": "23:00"}], "mar": [{"abre": "12:00", "cierra": "16:00"}, {"abre": "19:00", "cierra": "23:00"}], "mie": [{"abre": "12:00", "cierra": "16:00"}, {"abre": "19:00", "cierra": "23:00"}], "jue": [{"abre": "12:00", "cierra": "16:00"}, {"abre": "19:00", "cierra": "23:30"}], "vie": [{"abre": "12:00", "cierra": "00:30"}], "sab": [{"abre": "12:00", "cierra": "00:30"}], "dom": [{"abre": "12:00", "cierra": "17:00"}]}', 'aprobado'),
  ('a0000000-0000-0000-0000-000000000011', 'Café Tinta', '76.315.748-2', 'José Domingo Cañas 2050', 'Ñuñoa',
   extensions.st_setsrid(extensions.st_makepoint(-70.604, -33.459), 4326)::extensions.geography, 'otro',
   '{"lun": [{"abre": "10:00", "cierra": "19:30"}], "mar": [{"abre": "10:00", "cierra": "19:30"}], "mie": [{"abre": "10:00", "cierra": "19:30"}], "jue": [{"abre": "10:00", "cierra": "19:30"}], "vie": [{"abre": "10:00", "cierra": "19:30"}], "sab": [{"abre": "10:00", "cierra": "15:00"}], "dom": []}', 'aprobado'),
  ('a0000000-0000-0000-0000-000000000012', 'Taller Rueda', '77.519.063-9', 'Av. Irarrázaval 2550', 'Ñuñoa',
   extensions.st_setsrid(extensions.st_makepoint(-70.608, -33.4555), 4326)::extensions.geography, 'otro',
   '{"lun": [{"abre": "10:00", "cierra": "19:30"}], "mar": [{"abre": "10:00", "cierra": "19:30"}], "mie": [{"abre": "10:00", "cierra": "19:30"}], "jue": [{"abre": "10:00", "cierra": "19:30"}], "vie": [{"abre": "10:00", "cierra": "19:30"}], "sab": [{"abre": "10:00", "cierra": "15:00"}], "dom": []}', 'aprobado')
on conflict (id) do update set nombre = excluded.nombre, rut = excluded.rut, direccion = excluded.direccion,
  comuna = excluded.comuna, ubicacion = excluded.ubicacion, categoria = excluded.categoria,
  horario = excluded.horario, estado = excluded.estado;

-- Los premios sin id fijo del seed original se desactivan (no se borran: pueden tener canjes).
update public.premios set activo = false
where comercio_id::text like 'a0000000-%' and id::text not like 'b0000000-%';

insert into public.premios (id, comercio_id, titulo, descripcion, precio_patas, cupo_diario, activo) values
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'Café cortado', 'Cortado mediano con leche a elección.', 18, 12, true),
  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'Medialuna de mantequilla', 'Recién horneada, del día.', 10, 20, true),
  ('b0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'Desayuno Brote', 'Café de grano + tostada de palta.', 55, 5, true),
  ('b0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000002', 'Limonada de menta', 'Limonada natural 400 ml.', 15, 10, true),
  ('b0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000002', 'Postre del día', 'Postre casero a elección.', 25, 6, true),
  ('b0000000-0000-0000-0000-000000000006', 'a0000000-0000-0000-0000-000000000002', 'Almuerzo ejecutivo', 'Entrada, fondo y bebida, de lunes a viernes.', 90, 3, true),
  ('b0000000-0000-0000-0000-000000000007', 'a0000000-0000-0000-0000-000000000003', 'Clase de yoga', 'Una clase grupal de 60 minutos.', 80, 4, true),
  ('b0000000-0000-0000-0000-000000000008', 'a0000000-0000-0000-0000-000000000003', 'Kombucha', 'Kombucha artesanal 330 ml.', 20, 10, true),
  ('b0000000-0000-0000-0000-000000000009', 'a0000000-0000-0000-0000-000000000005', 'Marraqueta y café', 'Pan del día con café de filtro.', 22, 10, true),
  ('b0000000-0000-0000-0000-000000000010', 'a0000000-0000-0000-0000-000000000005', 'Pan de masa madre', 'Hogaza de 500 g.', 40, 4, true),
  ('b0000000-0000-0000-0000-000000000011', 'a0000000-0000-0000-0000-000000000006', 'Jugo natural', 'Jugo de fruta de la estación 500 ml.', 22, 15, true),
  ('b0000000-0000-0000-0000-000000000012', 'a0000000-0000-0000-0000-000000000006', 'Smoothie verde', 'Espinaca, piña y jengibre.', 30, 8, true),
  ('b0000000-0000-0000-0000-000000000013', 'a0000000-0000-0000-0000-000000000007', 'Espresso doble', 'Café de especialidad.', 15, 15, true),
  ('b0000000-0000-0000-0000-000000000014', 'a0000000-0000-0000-0000-000000000007', 'Latte de avena', 'Latte mediano con bebida de avena.', 24, 10, true),
  ('b0000000-0000-0000-0000-000000000015', 'a0000000-0000-0000-0000-000000000008', 'Bowl mediano', 'Base, proteína y tres toppings.', 60, 6, true),
  ('b0000000-0000-0000-0000-000000000016', 'a0000000-0000-0000-0000-000000000008', 'Agua saborizada', 'Agua con fruta natural 500 ml.', 12, 20, true),
  ('b0000000-0000-0000-0000-000000000017', 'a0000000-0000-0000-0000-000000000009', 'Clase de pilates mat', 'Clase grupal de 50 minutos.', 90, 3, true),
  ('b0000000-0000-0000-0000-000000000018', 'a0000000-0000-0000-0000-000000000010', 'Helado de una bola', 'Sabor a elección, en vaso o cono.', 20, 15, true),
  ('b0000000-0000-0000-0000-000000000019', 'a0000000-0000-0000-0000-000000000010', 'Paleta de fruta', 'Paleta artesanal de fruta natural.', 14, 15, true),
  ('b0000000-0000-0000-0000-000000000020', 'a0000000-0000-0000-0000-000000000011', 'Té y galleta', 'Té en hebras con galleta de avena.', 16, 10, true),
  ('b0000000-0000-0000-0000-000000000021', 'a0000000-0000-0000-0000-000000000011', 'Descuento en libros', '10% en un libro a elección.', 35, 5, true),
  ('b0000000-0000-0000-0000-000000000022', 'a0000000-0000-0000-0000-000000000012', 'Revisión de bicicleta', 'Ajuste de frenos y cambios.', 70, 2, true)
on conflict (id) do update set titulo = excluded.titulo, descripcion = excluded.descripcion,
  precio_patas = excluded.precio_patas, cupo_diario = excluded.cupo_diario, activo = true;

-- Desafío -----------------------------------------------------------------------------
update public.desafios
set marca = 'Agua Cumbre'
where id = 'd0000000-0000-0000-0000-000000000001';

-- Personas de demostración (sin contraseña ni celular: no pueden iniciar sesión) ---------
insert into auth.users (instance_id, id, aud, role, email, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'demo01@example.com', now() - interval '40 days', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'demo02@example.com', now() - interval '40 days', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000003', 'authenticated', 'authenticated', 'demo03@example.com', now() - interval '40 days', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000004', 'authenticated', 'authenticated', 'demo04@example.com', now() - interval '40 days', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000005', 'authenticated', 'authenticated', 'demo05@example.com', now() - interval '40 days', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000006', 'authenticated', 'authenticated', 'demo06@example.com', now() - interval '40 days', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000007', 'authenticated', 'authenticated', 'demo07@example.com', now() - interval '40 days', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000008', 'authenticated', 'authenticated', 'demo08@example.com', now() - interval '40 days', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000009', 'authenticated', 'authenticated', 'demo09@example.com', now() - interval '40 days', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000010', 'authenticated', 'authenticated', 'demo10@example.com', now() - interval '40 days', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000011', 'authenticated', 'authenticated', 'demo11@example.com', now() - interval '40 days', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000012', 'authenticated', 'authenticated', 'demo12@example.com', now() - interval '40 days', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000013', 'authenticated', 'authenticated', 'demo13@example.com', now() - interval '40 days', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000014', 'authenticated', 'authenticated', 'demo14@example.com', now() - interval '40 days', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000015', 'authenticated', 'authenticated', 'demo15@example.com', now() - interval '40 days', now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000016', 'authenticated', 'authenticated', 'demo16@example.com', now() - interval '40 days', now(), '{"provider":"email","providers":["email"]}', '{}')
on conflict (id) do nothing;

update public.perfiles p set nombre = d.nombre, comuna = d.comuna, fecha_nacimiento = d.nacimiento,
  creado_en = now() - interval '40 days'
from (values
  ('c0000000-0000-0000-0000-000000000001'::uuid, 'Valentina', 'Providencia', date '1977-02-11', 9800),
  ('c0000000-0000-0000-0000-000000000002'::uuid, 'Matías', 'Ñuñoa', date '1979-03-12', 8700),
  ('c0000000-0000-0000-0000-000000000003'::uuid, 'Catalina', 'Ñuñoa', date '1981-04-13', 11200),
  ('c0000000-0000-0000-0000-000000000004'::uuid, 'Benjamín', 'Las Condes', date '1983-05-14', 7600),
  ('c0000000-0000-0000-0000-000000000005'::uuid, 'Fernanda', 'Santiago', date '1985-06-15', 8200),
  ('c0000000-0000-0000-0000-000000000006'::uuid, 'Tomás', 'Providencia', date '1987-07-16', 10400),
  ('c0000000-0000-0000-0000-000000000007'::uuid, 'Javiera', 'La Reina', date '1989-08-17', 9100),
  ('c0000000-0000-0000-0000-000000000008'::uuid, 'Diego', 'Macul', date '1991-09-18', 6900),
  ('c0000000-0000-0000-0000-000000000009'::uuid, 'Antonia', 'Ñuñoa', date '1993-01-10', 12300),
  ('c0000000-0000-0000-0000-000000000010'::uuid, 'Sebastián', 'Santiago', date '1995-02-11', 7300),
  ('c0000000-0000-0000-0000-000000000011'::uuid, 'Isidora', 'Providencia', date '1997-03-12', 8800),
  ('c0000000-0000-0000-0000-000000000012'::uuid, 'Nicolás', 'Las Condes', date '1999-04-13', 9500),
  ('c0000000-0000-0000-0000-000000000013'::uuid, 'Martina', 'Vitacura', date '2001-05-14', 7900),
  ('c0000000-0000-0000-0000-000000000014'::uuid, 'Joaquín', 'Ñuñoa', date '2003-06-15', 10100),
  ('c0000000-0000-0000-0000-000000000015'::uuid, 'Florencia', 'La Reina', date '2005-07-16', 8400),
  ('c0000000-0000-0000-0000-000000000016'::uuid, 'Lucas', 'Macul', date '2007-08-17', 6500)
) as d(id, nombre, comuna, nacimiento, base)
where p.id = d.id;

-- Pasos de cada persona demo desde el inicio del desafío hasta ayer (valores estables por
-- persona y día, sin azar, para que el script dé siempre lo mismo).
with demo(id, base) as (values
  ('c0000000-0000-0000-0000-000000000001'::uuid, 9800),
  ('c0000000-0000-0000-0000-000000000002'::uuid, 8700),
  ('c0000000-0000-0000-0000-000000000003'::uuid, 11200),
  ('c0000000-0000-0000-0000-000000000004'::uuid, 7600),
  ('c0000000-0000-0000-0000-000000000005'::uuid, 8200),
  ('c0000000-0000-0000-0000-000000000006'::uuid, 10400),
  ('c0000000-0000-0000-0000-000000000007'::uuid, 9100),
  ('c0000000-0000-0000-0000-000000000008'::uuid, 6900),
  ('c0000000-0000-0000-0000-000000000009'::uuid, 12300),
  ('c0000000-0000-0000-0000-000000000010'::uuid, 7300),
  ('c0000000-0000-0000-0000-000000000011'::uuid, 8800),
  ('c0000000-0000-0000-0000-000000000012'::uuid, 9500),
  ('c0000000-0000-0000-0000-000000000013'::uuid, 7900),
  ('c0000000-0000-0000-0000-000000000014'::uuid, 10100),
  ('c0000000-0000-0000-0000-000000000015'::uuid, 8400),
  ('c0000000-0000-0000-0000-000000000016'::uuid, 6500)
), dias as (
  select d.id, f::date as fecha,
         greatest(1500, d.base + ((hashtext(d.id::text || f::date::text) % 4000)))::int as pasos
  from demo d,
       generate_series((select inicio from public.desafios where id = 'd0000000-0000-0000-0000-000000000001'),
                       public.hoy_chile() - 1, interval '1 day') f
)
insert into public.pasos_diarios (perfil_id, fecha, pasos, fuente, patas_otorgadas)
select id, fecha, pasos, 'demo', least(15, pasos / 1000) from dias
on conflict (perfil_id, fecha) do nothing;

insert into public.movimientos_patas (perfil_id, tipo, cantidad, origen, referencia_id, vence_el, creado_en)
select pd.perfil_id, 'ganada', pd.patas_otorgadas, 'pasos', pd.id, pd.fecha + 60,
       (pd.fecha + time '23:00') at time zone 'America/Santiago'
from public.pasos_diarios pd
where pd.perfil_id::text like 'c0000000-%' and pd.patas_otorgadas > 0
  and not exists (select 1 from public.movimientos_patas m where m.referencia_id = pd.id);

-- Usuaria de prueba (+56 9 0000 0001) ---------------------------------------------------
do $$
declare
  v_id uuid;
  v_hoy date := public.hoy_chile();
begin
  select id into v_id from public.perfiles where celular in ('56900000001', '+56900000001');
  if v_id is null then
    raise notice 'No existe la usuaria de prueba: inicia sesión una vez con +56 9 0000 0001 y vuelve a correr.';
    return;
  end if;

  -- Registrada hace 5 semanas, para que el historial sea coherente.
  update public.perfiles set creado_en = least(creado_en, now() - interval '35 days') where id = v_id;

  -- Pasos de los últimos 34 días (sin hoy, que viene del teléfono). Los últimos 6 días
  -- superan el mínimo de la racha, así la semana se ve completa al sumar hoy.
  insert into public.pasos_diarios (perfil_id, fecha, pasos, fuente, patas_otorgadas)
  select v_id, f::date, p, 'demo', least(15, p / 1000)
  from (
    select f, case when f::date >= v_hoy - 6 then 7200 + abs(hashtext(f::text)) % 4500
                   else 3500 + abs(hashtext(f::text)) % 8000 end as p
    from generate_series(v_hoy - 34, v_hoy - 1, interval '1 day') f
  ) s
  on conflict (perfil_id, fecha) do nothing;

  insert into public.movimientos_patas (perfil_id, tipo, cantidad, origen, referencia_id, vence_el, creado_en)
  select v_id, 'ganada', pd.patas_otorgadas, 'pasos', pd.id, pd.fecha + 60,
         (pd.fecha + time '23:00') at time zone 'America/Santiago'
  from public.pasos_diarios pd
  where pd.perfil_id = v_id and pd.fuente = 'demo' and pd.patas_otorgadas > 0
    and not exists (select 1 from public.movimientos_patas m where m.referencia_id = pd.id);

  -- Bono de racha de hace dos semanas.
  insert into public.movimientos_patas (perfil_id, tipo, cantidad, origen, referencia_id, vence_el, creado_en)
  select v_id, 'bono_racha', 5, 'pasos', 'e0000000-0000-0000-0000-000000000099', v_hoy - 14 + 60,
         ((v_hoy - 14) + time '03:10') at time zone 'America/Santiago'
  where not exists (select 1 from public.movimientos_patas
                    where referencia_id = 'e0000000-0000-0000-0000-000000000099');

  -- Dos canjes ya validados (fuera de la ventana de frecuencia, para que pueda volver a canjear).
  insert into public.canjes (id, perfil_id, premio_id, comercio_id, codigo, precio_patas, fecha,
                             expira_en, estado, validado_en, creado_en)
  values
    ('e0000000-0000-0000-0000-000000000001', v_id, 'b0000000-0000-0000-0000-000000000014',
     'a0000000-0000-0000-0000-000000000007', '4821', 24, v_hoy - 20,
     ((v_hoy - 20) + time '09:15') at time zone 'America/Santiago',
     'validado', ((v_hoy - 20) + time '09:13') at time zone 'America/Santiago',
     ((v_hoy - 20) + time '09:12') at time zone 'America/Santiago'),
    ('e0000000-0000-0000-0000-000000000002', v_id, 'b0000000-0000-0000-0000-000000000011',
     'a0000000-0000-0000-0000-000000000006', '7350', 22, v_hoy - 17,
     ((v_hoy - 17) + time '17:43') at time zone 'America/Santiago',
     'validado', ((v_hoy - 17) + time '17:41') at time zone 'America/Santiago',
     ((v_hoy - 17) + time '17:40') at time zone 'America/Santiago')
  on conflict (id) do nothing;

  insert into public.movimientos_patas (perfil_id, tipo, cantidad, origen, referencia_id, creado_en)
  select v_id, 'gastada', -c.precio_patas, 'canje', c.id, c.validado_en
  from public.canjes c
  where c.id in ('e0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000002')
    and not exists (select 1 from public.movimientos_patas m where m.referencia_id = c.id);

  insert into public.notificaciones (perfil_id, tipo, datos, referencia_id, leida, creado_en)
  select v_id, 'canje_validado',
         jsonb_build_object('premio', p.titulo, 'comercio', co.nombre, 'patas', c.precio_patas),
         c.id, true, c.validado_en
  from public.canjes c
  join public.premios p on p.id = c.premio_id
  join public.comercios co on co.id = c.comercio_id
  where c.id in ('e0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000002')
  on conflict do nothing;
end
$$;

commit;
