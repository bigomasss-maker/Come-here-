
/* ==================================
   COME HERE — STORAGE SECURITY
   PART 13
================================== */

-- 1. CREATE MEDIA BUCKET

INSERT INTO storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
VALUES (
    'come-here-media',
    'come-here-media',
    true,
    52428800,
    ARRAY[
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/gif',
        'video/mp4',
        'video/webm',
        'video/quicktime'
    ]
)
ON CONFLICT (id) DO NOTHING;


-- 2. REMOVE OLD POLICIES WITH THESE NAMES

DROP POLICY IF EXISTS
"Public can view Come Here media"
ON storage.objects;

DROP POLICY IF EXISTS
"Users can upload own Come Here media"
ON storage.objects;

DROP POLICY IF EXISTS
"Users can delete own Come Here media"
ON storage.objects;


-- 3. ALLOW PUBLIC MEDIA VIEWING

CREATE POLICY "Public can view Come Here media"
ON storage.objects
FOR SELECT
TO public
USING (
    bucket_id = 'come-here-media'
);


-- 4. ALLOW USERS TO UPLOAD INTO THEIR OWN FOLDER

CREATE POLICY "Users can upload own Come Here media"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'come-here-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
);


-- 5. ALLOW USERS TO DELETE THEIR OWN MEDIA

CREATE POLICY "Users can delete own Come Here media"
ON storage.objects
FOR DELETE
TO authenticated
USING (
    bucket_id = 'come-here-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
);


-- 6. FINISH

SELECT
    'Come Here storage policies created!'
    AS status;
