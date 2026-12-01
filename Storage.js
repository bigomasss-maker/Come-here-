
/* ==================================
   COME HERE — MEDIA STORAGE
   PART 12
================================== */

(function () {
  "use strict";

  const BUCKET = "come-here-media";

  const IMAGE_LIMIT = 10 * 1024 * 1024; // 10 MB
  const VIDEO_LIMIT = 50 * 1024 * 1024; // 50 MB

  const ALLOWED_IMAGES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif"
  ];

  const ALLOWED_VIDEOS = [
    "video/mp4",
    "video/webm",
    "video/quicktime"
  ];

  function getDB() {
    if (
      !window.isComeHereSupabaseReady ||
      !window.comeHereSupabase
    ) {
      throw new Error("Supabase is not connected.");
    }

    return window.comeHereSupabase;
  }

  async function getUser() {
    const db = getDB();

    const { data, error } = await db.auth.getUser();

    if (error) throw error;

    if (!data.user) {
      throw new Error("Please login first.");
    }

    return data.user;
  }

  function getExtension(file) {
    const extensions = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "image/gif": "gif",
      "video/mp4": "mp4",
      "video/webm": "webm",
      "video/quicktime": "mov"
    };

    return extensions[file.type] || null;
  }

  // UPLOAD IMAGE OR VIDEO
  async function uploadMedia(file) {
    const db = getDB();
    const user = await getUser();

    if (!(file instanceof File)) {
      throw new Error("Please select a valid file.");
    }

    const isImage = ALLOWED_IMAGES.includes(file.type);
    const isVideo = ALLOWED_VIDEOS.includes(file.type);

    if (!isImage && !isVideo) {
      throw new Error("This image or video format is not supported.");
    }

    if (isImage && file.size > IMAGE_LIMIT) {
      throw new Error("Image must not exceed 10 MB.");
    }

    if (isVideo && file.size > VIDEO_LIMIT) {
      throw new Error("Video must not exceed 50 MB.");
    }

    const extension = getExtension(file);

    if (!extension) {
      throw new Error("Invalid file extension.");
    }

    const fileName =
      crypto.randomUUID() + "." + extension;

    const filePath = user.id + "/" + fileName;

    const { data, error } = await db.storage
      .from(BUCKET)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type
      });

    if (error) throw error;

    const { data: publicData } = db.storage
      .from(BUCKET)
      .getPublicUrl(data.path);

    return {
      path: data.path,
      media_url: publicData.publicUrl,
      media_type: isVideo ? "video" : "image",
      file_name: file.name
    };
  }

  // DELETE OWN MEDIA
  async function deleteMedia(filePath) {
    const db = getDB();
    const user = await getUser();

    if (
      typeof filePath !== "string" ||
      !filePath.startsWith(user.id + "/")
    ) {
      throw new Error("You cannot delete this file.");
    }

    const { error } = await db.storage
      .from(BUCKET)
      .remove([filePath]);

    if (error) throw error;

    return true;
  }

  // EXPORT FUNCTIONS
  window.ComeHereStorage = {
    upload: uploadMedia,
    delete: deleteMedia
  };

  console.log("Come Here: Storage system loaded.");

})();
