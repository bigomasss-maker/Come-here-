/* ==================================
   COME HERE — MEDIA STORAGE
   Uses the existing PRIVATE buckets:
     avatars      profile pictures
     videos       posts and Reels
     story-media  Status updates

   Nothing here makes a file public. Files are shown
   with short-lived signed links (getSignedUrl).

   Every file is saved inside a folder named after the
   user's id:  <user_id>/<random>.<ext>
   Supabase Storage policies must enforce the same rule
   (see migrations/001_auth_profiles.sql).
================================== */

(function () {
  "use strict";

  const MB = 1024 * 1024;

  const IMAGE_TYPES = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif"
  };

  const VIDEO_TYPES = {
    "video/mp4": "mp4",
    "video/webm": "webm",
    "video/quicktime": "mov"
  };

  // What each bucket accepts
  const BUCKETS = {
    avatars: { images: true, videos: false, imageLimit: 5 * MB, videoLimit: 0 },
    videos: { images: true, videos: true, imageLimit: 10 * MB, videoLimit: 50 * MB },
    "story-media": { images: true, videos: true, imageLimit: 10 * MB, videoLimit: 50 * MB }
  };

  const SIGNED_URL_SECONDS = 60 * 60; // 1 hour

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

  function getRules(bucket) {
    const rules = BUCKETS[bucket];

    if (!rules) {
      throw new Error("Unknown storage bucket.");
    }

    return rules;
  }

  // Checks type and size. Returns { extension, mediaType }.
  function validateFile(file, bucket) {
    const rules = getRules(bucket);

    if (typeof File === "undefined" || !(file instanceof File)) {
      throw new Error("Please select a valid file.");
    }

    if (IMAGE_TYPES[file.type]) {
      if (!rules.images) {
        throw new Error("Only videos can be uploaded here.");
      }

      if (file.size > rules.imageLimit) {
        throw new Error(
          "Image must not exceed " + rules.imageLimit / MB + " MB."
        );
      }

      return { extension: IMAGE_TYPES[file.type], mediaType: "image" };
    }

    if (VIDEO_TYPES[file.type]) {
      if (!rules.videos) {
        throw new Error("Only images can be uploaded here.");
      }

      if (file.size > rules.videoLimit) {
        throw new Error(
          "Video must not exceed " + rules.videoLimit / MB + " MB."
        );
      }

      return { extension: VIDEO_TYPES[file.type], mediaType: "video" };
    }

    throw new Error("This image or video format is not supported.");
  }

  // UPLOAD A FILE INTO THE LOGGED-IN USER'S OWN FOLDER
  // Returns the storage path (not a link). Save the path in the database.
  async function upload(file, options) {
    const bucket = (options && options.bucket) || "videos";

    const db = getDB();
    const user = await getUser();
    const checked = validateFile(file, bucket);

    const path =
      user.id + "/" + crypto.randomUUID() + "." + checked.extension;

    const { error } = await db.storage
      .from(bucket)
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type
      });

    if (error) throw error;

    return {
      bucket: bucket,
      path: path,
      media_type: checked.mediaType
    };
  }

  // PROFILE PICTURE
  function uploadAvatar(file) {
    return upload(file, { bucket: "avatars" });
  }

  // SHORT-LIVED LINK TO A PRIVATE FILE
  // Returns null when there is no path or the link cannot be made
  // (for example when the viewer is not allowed to see the file).
  async function getSignedUrl(bucket, path, seconds) {
    if (!path || typeof path !== "string") return null;

    getRules(bucket);

    const db = getDB();

    const { data, error } = await db.storage
      .from(bucket)
      .createSignedUrl(path, seconds || SIGNED_URL_SECONDS);

    if (error || !data) return null;

    return data.signedUrl;
  }

  // DELETE ONE OF MY OWN FILES
  async function remove(bucket, path) {
    getRules(bucket);

    const db = getDB();
    const user = await getUser();

    if (
      typeof path !== "string" ||
      !path.startsWith(user.id + "/") ||
      path.includes("..")
    ) {
      throw new Error("You cannot delete this file.");
    }

    const { error } = await db.storage
      .from(bucket)
      .remove([path]);

    if (error) throw error;

    return true;
  }

  window.ComeHereStorage = {
    upload: upload,
    uploadAvatar: uploadAvatar,
    getSignedUrl: getSignedUrl,
    remove: remove,
    validate: validateFile
  };

  console.log("Come Here: Storage system loaded.");

})();
