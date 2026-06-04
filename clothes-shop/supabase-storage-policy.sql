-- Allow public uploads/reads/deletes on product-images bucket
create policy "Public insert product-images" on storage.objects
  for insert with check (bucket_id = 'product-images');

create policy "Public select product-images" on storage.objects
  for select using (bucket_id = 'product-images');

create policy "Public delete product-images" on storage.objects
  for delete using (bucket_id = 'product-images');

create policy "Public update product-images" on storage.objects
  for update using (bucket_id = 'product-images');
