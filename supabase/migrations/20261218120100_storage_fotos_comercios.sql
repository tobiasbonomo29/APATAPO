-- Bucket de fotos de los locales. Público para leer (la app muestra la foto sin sesión de
-- Storage); solo el dueño del comercio sube o borra archivos dentro de la carpeta con el
-- id de su comercio. Límite de 5 MB y solo JPG, PNG o WebP (lo aplica Storage).
--
-- Solo Supabase: los tests con PGlite no tienen el esquema storage (ver supabase/tests/db.ts).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comercios', 'comercios', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "dueno sube fotos de su comercio" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'comercios'
    and public.es_de_comercio(public.comercio_de_ruta(name), true)
  );

create policy "dueno borra fotos de su comercio" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'comercios'
    and public.es_de_comercio(public.comercio_de_ruta(name), true)
  );
