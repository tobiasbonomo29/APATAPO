-- Datos de prueba para desarrollo local. SIEMPRE ficticios: nunca datos personales reales.
-- Los parámetros de negocio se cargan en las migraciones, no acá.
-- Nombres, RUT y direcciones son inventados; las coordenadas son puntos genéricos de Ñuñoa
-- y Providencia para probar el mapa.

insert into public.comercios (id, nombre, rut, direccion, comuna, ubicacion, categoria, horario, estado)
values
  ('a0000000-0000-0000-0000-000000000001', 'Café Prueba Uno', '11.111.111-1', 'Calle Ficticia 100', 'Ñuñoa',
   extensions.st_setsrid(extensions.st_makepoint(-70.5975, -33.4569), 4326)::extensions.geography, 'cafe',
   '{"lun":[{"abre":"08:00","cierra":"20:00"}],"mar":[{"abre":"08:00","cierra":"20:00"}],"mie":[{"abre":"08:00","cierra":"20:00"}],"jue":[{"abre":"08:00","cierra":"20:00"}],"vie":[{"abre":"08:00","cierra":"22:00"}],"sab":[{"abre":"10:00","cierra":"22:00"}],"dom":[]}',
   'aprobado'),
  ('a0000000-0000-0000-0000-000000000002', 'Comida Prueba Dos', '22.222.222-2', 'Avenida Inventada 200', 'Ñuñoa',
   extensions.st_setsrid(extensions.st_makepoint(-70.6012, -33.4541), 4326)::extensions.geography, 'comida',
   '{"lun":[{"abre":"12:00","cierra":"16:00"},{"abre":"19:00","cierra":"23:30"}],"mar":[{"abre":"12:00","cierra":"16:00"}],"mie":[{"abre":"12:00","cierra":"16:00"}],"jue":[{"abre":"12:00","cierra":"16:00"}],"vie":[{"abre":"12:00","cierra":"16:00"},{"abre":"19:00","cierra":"02:00"}],"sab":[{"abre":"19:00","cierra":"02:00"}],"dom":[{"abre":"12:00","cierra":"17:00"}]}',
   'aprobado'),
  ('a0000000-0000-0000-0000-000000000003', 'Bienestar Prueba Tres', '33.333.333-3', 'Pasaje Imaginario 300', 'Providencia',
   extensions.st_setsrid(extensions.st_makepoint(-70.6109, -33.4263), 4326)::extensions.geography, 'bienestar',
   '{"lun":[{"abre":"07:00","cierra":"21:00"}],"mar":[{"abre":"07:00","cierra":"21:00"}],"mie":[{"abre":"07:00","cierra":"21:00"}],"jue":[{"abre":"07:00","cierra":"21:00"}],"vie":[{"abre":"07:00","cierra":"21:00"}],"sab":[{"abre":"09:00","cierra":"14:00"}],"dom":[]}',
   'aprobado'),
  ('a0000000-0000-0000-0000-000000000004', 'Café Pendiente', '44.444.444-4', 'Calle Sin Aprobar 400', 'Ñuñoa',
   extensions.st_setsrid(extensions.st_makepoint(-70.5990, -33.4580), 4326)::extensions.geography, 'cafe',
   '{}', 'pendiente');

insert into public.premios (comercio_id, titulo, descripcion, precio_patas, cupo_diario) values
  ('a0000000-0000-0000-0000-000000000001', 'Café cortado', 'Café cortado tamaño mediano.', 12, 10),
  ('a0000000-0000-0000-0000-000000000001', 'Medialuna', 'Una medialuna del día.', 8, 15),
  ('a0000000-0000-0000-0000-000000000002', 'Postre del día', 'Postre a elección del día.', 25, 5),
  ('a0000000-0000-0000-0000-000000000002', 'Limonada', 'Limonada natural 400 ml.', 15, 8),
  ('a0000000-0000-0000-0000-000000000003', 'Clase de prueba', 'Una clase grupal de yoga.', 60, 3);
