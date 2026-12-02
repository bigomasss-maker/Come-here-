/* ==========================================
   COME HERE — HOME PAGE
   Feed, Reels, Friends and Profile screens.
   Uses the modules that already exist:
   ComeHereAuth, ComeHereProfile, ComeHerePosts,
   ComeHereFeed, ComeHereLikes, ComeHereComments,
   ComeHereFriends and ComeHereStorage.

   All user text is written with textContent,
   never innerHTML, so posts cannot run scripts.
   ========================================== */

(function () {
  "use strict";

  /* ---------- small helpers ---------- */

  const $ = (id) => document.getElementById(id);

  function t(key) {
    if (!window.ComeHereLanguage) return key;
    return window.ComeHereLanguage.get(
      window.ComeHereLanguage.current(),
      key
    );
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  // Button whose text follows the selected language
  function button(className, key, onClick) {
    const node = el("button", className, t(key));
    node.type = "button";
    node.setAttribute("data-i18n", key);
    node.addEventListener("click", onClick);
    return node;
  }

  function errorText(error) {
    return (error && error.message) || t("errorGeneric");
  }

  let toastTimer = null;

  function toast(message, isError) {
    const box = $("toast");
    box.textContent = message;
    box.classList.toggle("error", Boolean(isError));
    box.classList.add("show");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      box.classList.remove("show");
    }, 3500);
  }

  function safeHttps(url) {
    if (!url) return null;

    try {
      const parsed = new URL(url);
      return parsed.protocol === "https:" ? parsed.href : null;
    } catch (error) {
      return null;
    }
  }

  function xmlEscape(text) {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  // Round picture with the first letter, used when there is no photo
  function placeholderAvatar(name) {
    const letter = xmlEscape(
      (String(name || "?").trim().charAt(0) || "?").toUpperCase()
    );

    const svg =
      "<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'>" +
      "<rect width='96' height='96' fill='#7957FF'/>" +
      "<text x='48' y='62' font-size='44' font-family='Arial' " +
      "font-weight='700' text-anchor='middle' fill='white'>" +
      letter +
      "</text></svg>";

    return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  }

  function displayName(profile) {
    if (!profile) return t("member");
    return profile.full_name || profile.username || t("member");
  }

  function avatarImage(profile, extraClass) {
    const image = el("img", "avatar" + (extraClass ? " " + extraClass : ""));
    image.alt = "";
    image.loading = "lazy";
    image.src =
      safeHttps(profile && profile.avatar_url) ||
      placeholderAvatar(displayName(profile));
    return image;
  }

  function timeAgo(iso) {
    const diff = (new Date(iso).getTime() - Date.now()) / 1000;
    const abs = Math.abs(diff);

    if (Number.isNaN(diff) || abs < 45) return t("justNow");

    let formatter;

    try {
      formatter = new Intl.RelativeTimeFormat(
        window.ComeHereLanguage.current(),
        { numeric: "auto" }
      );
    } catch (error) {
      formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
    }

    const units = [
      ["year", 31536000],
      ["month", 2592000],
      ["day", 86400],
      ["hour", 3600],
      ["minute", 60]
    ];

    for (const [unit, seconds] of units) {
      if (abs >= seconds) {
        return formatter.format(Math.round(diff / seconds), unit);
      }
    }

    return formatter.format(Math.round(diff / 60), "minute");
  }

  // Turns a public file link into the path used by storage.delete()
  function storagePathFromUrl(url) {
    const marker = "/come-here-media/";
    const index = String(url || "").indexOf(marker);

    if (index === -1) return null;

    return decodeURIComponent(
      url.slice(index + marker.length).split("?")[0]
    );
  }

  async function deleteMediaFile(url) {
    const path = storagePathFromUrl(url);

    if (!path) return;

    try {
      await window.ComeHereStorage.delete(path);
    } catch (error) {
      console.warn("Come Here: media file was not removed.", error);
    }
  }

  /* ---------- language list ---------- */

  // Fill the language menu before language.js starts (DOMContentLoaded)
  (function fillLanguages() {
    const select = $("language");

    if (!select || !window.ComeHereLanguage) return;

    Object.entries(window.ComeHereLanguage.languages).forEach(
      ([code, language]) => {
        const option = document.createElement("option");
        option.value = code;
        option.textContent = language.name || code;
        select.appendChild(option);
      }
    );
  })();

  /* ---------- state ---------- */

  const state = {
    user: null,
    profile: null,
    filter: "all",
    relations: {},
    warnedAboutProfiles: false,
    loaded: { reels: false, friends: false, profile: false }
  };

  /* ---------- comments ---------- */

  function buildComment(comment, author, onDeleted) {
    const row = el("div", "comment");
    row.appendChild(avatarImage(author));

    const body = el("div", "comment-body");
    body.appendChild(el("b", "", displayName(author)));

    if (comment.user_id === state.user.id) {
      const remove = button("comment-del", "delete", async () => {
        if (!window.confirm(t("confirmDeleteComment"))) return;

        remove.disabled = true;

        try {
          await window.ComeHereComments.delete(comment.id);
          row.remove();
          onDeleted();
        } catch (error) {
          remove.disabled = false;
          toast(errorText(error), true);
        }
      });

      body.appendChild(remove);
    }

    body.appendChild(el("div", "comment-text", comment.content));
    row.appendChild(body);

    return row;
  }

  // Draws the comment area inside a post card
  function buildCommentsBox(post, setCount) {
    const box = el("div", "comments-box");
    const list = el("div", "");
    const moreButton = button("btn btn-outline", "loadMore", () => load());
    let page = 0;
    let total = post.comment_count;

    moreButton.hidden = true;

    function changeTotal(amount) {
      total = Math.max(0, total + amount);
      setCount(total);

      if (total === 0 && !list.children.length) {
        list.appendChild(el("div", "empty", t("noComments")));
      }
    }

    async function load() {
      moreButton.disabled = true;

      try {
        const comments = await window.ComeHereComments.get(post.id, page);
        const authors = await window.ComeHereProfile.getPublic(
          comments.map((comment) => comment.user_id)
        );

        if (page === 0) list.replaceChildren();

        comments.forEach((comment) => {
          list.appendChild(
            buildComment(comment, authors[comment.user_id], () =>
              changeTotal(-1)
            )
          );
        });

        if (page === 0 && comments.length === 0) {
          list.appendChild(el("div", "empty", t("noComments")));
        }

        moreButton.hidden = comments.length < 20;
        page += 1;
      } catch (error) {
        toast(errorText(error), true);
      } finally {
        moreButton.disabled = false;
      }
    }

    const form = el("form", "comment-form");
    const input = el("input");
    input.type = "text";
    input.maxLength = 1000;
    input.placeholder = t("writeComment");
    input.setAttribute("data-i18n-placeholder", "writeComment");

    const send = el("button", "btn btn-primary", t("send"));
    send.type = "submit";
    send.setAttribute("data-i18n", "send");

    form.append(input, send);

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const text = input.value.trim();

      if (!text) return;

      send.disabled = true;

      try {
        const created = await window.ComeHereComments.create(post.id, text);

        if (list.querySelector(".empty")) list.replaceChildren();

        list.appendChild(
          buildComment(created, state.profile, () => changeTotal(-1))
        );

        input.value = "";
        changeTotal(1);
      } catch (error) {
        toast(errorText(error), true);
      } finally {
        send.disabled = false;
      }
    });

    box.append(list, moreButton, form);

    box.loadFirstPage = load;

    return box;
  }

  /* ---------- post card ---------- */

  function buildPost(post, onRemoved) {
    const card = el("article", "card post");
    const author = post.author;

    // header
    const head = el("div", "post-head");
    head.appendChild(avatarImage(author));

    const who = el("div", "who");
    who.appendChild(el("div", "post-name", displayName(author)));

    const meta = [];
    if (author && author.username) meta.push("@" + author.username);
    meta.push(timeAgo(post.created_at));
    if (post.post_type === "reel") meta.push("🎬");

    who.appendChild(el("div", "post-meta", meta.join(" · ")));
    head.appendChild(who);
    card.appendChild(head);

    // text
    if (post.content) {
      card.appendChild(el("div", "post-text", post.content));
    }

    // media
    const mediaUrl = safeHttps(post.media_url);

    if (mediaUrl) {
      const media = el("div", "post-media");

      if (post.media_type === "video") {
        const video = document.createElement("video");
        video.src = mediaUrl;
        video.controls = true;
        video.preload = "metadata";
        video.playsInline = true;
        media.appendChild(video);
      } else {
        const image = document.createElement("img");
        image.src = mediaUrl;
        image.alt = "";
        image.loading = "lazy";
        media.appendChild(image);
      }

      card.appendChild(media);
    }

    // actions
    const actions = el("div", "post-actions");

    let liked = post.liked_by_me;
    let likes = post.like_count;

    const likeButton = el("button", "action-btn");
    likeButton.type = "button";

    function paintLike() {
      likeButton.textContent = (liked ? "❤️ " : "🤍 ") + likes;
      likeButton.classList.toggle("liked", liked);
      likeButton.setAttribute("aria-pressed", String(liked));
      likeButton.title = t("like");
    }

    paintLike();

    likeButton.addEventListener("click", async () => {
      const before = liked;

      likeButton.disabled = true;
      liked = !liked;
      likes += liked ? 1 : -1;
      paintLike();

      try {
        if (liked) {
          await window.ComeHereLikes.like(post.id);
        } else {
          await window.ComeHereLikes.unlike(post.id);
        }
      } catch (error) {
        liked = before;
        likes += before ? 1 : -1;
        paintLike();
        toast(errorText(error), true);
      } finally {
        likeButton.disabled = false;
      }
    });

    const commentButton = el("button", "action-btn");
    commentButton.type = "button";
    commentButton.title = t("comments");

    function paintComments(count) {
      commentButton.textContent = "💬 " + count;
    }

    paintComments(post.comment_count);

    let commentsBox = null;

    commentButton.addEventListener("click", () => {
      if (commentsBox) {
        commentsBox.hidden = !commentsBox.hidden;
        return;
      }

      commentsBox = buildCommentsBox(post, paintComments);
      card.appendChild(commentsBox);
      commentsBox.loadFirstPage();
    });

    actions.append(likeButton, commentButton);

    if (post.is_mine) {
      const remove = button("action-btn danger", "delete", async () => {
        if (!window.confirm(t("confirmDeletePost"))) return;

        remove.disabled = true;

        try {
          await window.ComeHerePosts.delete(post.id);
          await deleteMediaFile(post.media_url);
          card.remove();
          onRemoved();
        } catch (error) {
          remove.disabled = false;
          toast(errorText(error), true);
        }
      });

      actions.appendChild(remove);
    }

    card.appendChild(actions);

    return card;
  }

  /* ---------- lists of posts ---------- */

  function warnIfProfilesMissing(posts) {
    if (
      !state.warnedAboutProfiles &&
      posts.length > 0 &&
      posts.every((post) => !post.author)
    ) {
      state.warnedAboutProfiles = true;
      toast(t("notConnected"), true);
    }
  }

  function createFeedList(listElement, moreButton, getType) {
    const s = { page: 0, loading: false };

    async function load(reset) {
      if (s.loading) return;

      s.loading = true;
      moreButton.disabled = true;

      if (reset) {
        s.page = 0;
        listElement.replaceChildren(el("div", "empty", t("loading")));
      }

      try {
        const result = await window.ComeHereFeed.getEnriched({
          page: s.page,
          type: getType()
        });

        if (reset) listElement.replaceChildren();

        result.posts.forEach((post) => {
          listElement.appendChild(
            buildPost(post, () => {
              if (!listElement.children.length) {
                listElement.appendChild(el("div", "empty", t("noPosts")));
              }
            })
          );
        });

        if (reset && result.posts.length === 0) {
          listElement.appendChild(el("div", "empty", t("noPosts")));
        }

        warnIfProfilesMissing(result.posts);

        moreButton.hidden = !result.hasMore;
        s.page += 1;
      } catch (error) {
        if (reset) listElement.replaceChildren();
        toast(errorText(error), true);
      } finally {
        s.loading = false;
        moreButton.disabled = false;
      }
    }

    moreButton.addEventListener("click", () => load(false));

    return { reload: () => load(true) };
  }

  const feedList = createFeedList(
    $("feedList"),
    $("feedMore"),
    () => state.filter
  );

  const reelsList = createFeedList(
    $("reelsList"),
    $("reelsMore"),
    () => "reel"
  );

  async function loadMyPosts() {
    const list = $("myPosts");

    list.replaceChildren(el("div", "empty", t("loading")));

    try {
      const mine = await window.ComeHerePosts.getMine();
      const posts = await window.ComeHereFeed.enrich(mine);

      list.replaceChildren();

      posts.forEach((post) => {
        list.appendChild(
          buildPost(post, () => {
            if (!list.children.length) {
              list.appendChild(el("div", "empty", t("noPosts")));
            }
          })
        );
      });

      if (posts.length === 0) {
        list.appendChild(el("div", "empty", t("noPosts")));
      }
    } catch (error) {
      list.replaceChildren();
      toast(errorText(error), true);
    }
  }

  /* ---------- composer ---------- */

  let selectedMedia = null;
  let previewUrl = null;

  function clearComposerMedia() {
    selectedMedia = null;
    $("composerFile").value = "";
    $("mediaPreview").replaceChildren();
    $("mediaPreview").hidden = true;

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
  }

  $("composerFile").addEventListener("change", (event) => {
    const file = event.target.files[0];

    clearComposerMedia();

    if (!file) return;

    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");

    if (!isImage && !isVideo) {
      toast(t("errorGeneric"), true);
      event.target.value = "";
      return;
    }

    selectedMedia = file;
    previewUrl = URL.createObjectURL(file);

    const preview = $("mediaPreview");
    const media = document.createElement(isVideo ? "video" : "img");
    media.src = previewUrl;

    if (isVideo) {
      media.controls = true;
      media.muted = true;
      media.playsInline = true;
    } else {
      media.alt = "";
    }

    preview.replaceChildren(media);
    preview.hidden = false;

    // A video most likely means a Reel
    if (isVideo) $("composerType").value = "reel";
  });

  $("composer").addEventListener("submit", async (event) => {
    event.preventDefault();

    const submit = $("composerSubmit");
    const text = $("composerText").value.trim();
    const type = $("composerType").value;

    if (type === "reel" && !(selectedMedia && selectedMedia.type.startsWith("video/"))) {
      toast(t("reelNeedsVideo"), true);
      return;
    }

    if (!text && !selectedMedia) {
      toast(t("whatsOnMind"), true);
      return;
    }

    submit.disabled = true;
    submit.textContent = t("publishing");

    let uploaded = null;

    try {
      if (selectedMedia) {
        uploaded = await window.ComeHereStorage.upload(selectedMedia);
      }

      try {
        await window.ComeHerePosts.create({
          post_type: type,
          content: text,
          media_url: uploaded ? uploaded.media_url : null,
          media_type: uploaded ? uploaded.media_type : "text"
        });
      } catch (createError) {
        // Do not leave an unused file in storage
        if (uploaded) {
          try {
            await window.ComeHereStorage.delete(uploaded.path);
          } catch (cleanupError) {
            console.warn(cleanupError);
          }
        }

        throw createError;
      }

      $("composerText").value = "";
      $("composerType").value = "post";
      clearComposerMedia();

      state.loaded.reels = false;
      state.loaded.profile = false;

      toast(t("published"));
      await feedList.reload();
    } catch (error) {
      toast(errorText(error), true);
    } finally {
      submit.disabled = false;
      submit.textContent = t("publish");
    }
  });

  /* ---------- filter chips ---------- */

  $("feedChips").addEventListener("click", (event) => {
    const chip = event.target.closest(".chip");

    if (!chip) return;

    state.filter = chip.getAttribute("data-filter");

    document.querySelectorAll("#feedChips .chip").forEach((node) => {
      node.classList.toggle("active", node === chip);
    });

    feedList.reload();
  });

  /* ---------- friends ---------- */

  function personRow(profile, actions) {
    const row = el("div", "person");
    row.appendChild(avatarImage(profile));

    const who = el("div", "who");
    who.appendChild(el("div", "post-name", displayName(profile)));

    if (profile && profile.username) {
      who.appendChild(el("div", "post-meta", "@" + profile.username));
    }

    row.appendChild(who);

    const box = el("div", "person-actions");

    actions.forEach((action) => box.appendChild(action));

    row.appendChild(box);

    return row;
  }

  function emptyLine(key) {
    const line = el("div", "empty", t(key));
    line.setAttribute("data-i18n", key);
    return line;
  }

  async function loadFriends() {
    try {
      const [relations, incoming, friends] = await Promise.all([
        window.ComeHereFriends.getRelations(),
        window.ComeHereFriends.getIncomingRequests(),
        window.ComeHereFriends.getFriends()
      ]);

      state.relations = relations;

      const profiles = await window.ComeHereProfile.getPublic([
        ...incoming.map((request) => request.user_id),
        ...friends.map((friend) => friend.friend_id)
      ]);

      // requests
      const requestList = $("requestList");
      requestList.replaceChildren();

      incoming.forEach((request) => {
        const accept = button("btn btn-primary", "accept", async () => {
          accept.disabled = true;

          try {
            await window.ComeHereFriends.acceptRequest(request.id);
            await loadFriends();
          } catch (error) {
            accept.disabled = false;
            toast(errorText(error), true);
          }
        });

        const decline = button("btn btn-outline", "decline", async () => {
          decline.disabled = true;

          try {
            await window.ComeHereFriends.rejectRequest(request.id);
            await loadFriends();
          } catch (error) {
            decline.disabled = false;
            toast(errorText(error), true);
          }
        });

        requestList.appendChild(
          personRow(profiles[request.user_id], [accept, decline])
        );
      });

      if (incoming.length === 0) {
        requestList.appendChild(emptyLine("noRequests"));
      }

      // friends
      const friendList = $("friendList");
      friendList.replaceChildren();

      friends.forEach((friend) => {
        const remove = button("btn btn-outline", "removeFriend", async () => {
          if (!window.confirm(t("confirmRemoveFriend"))) return;

          remove.disabled = true;

          try {
            await window.ComeHereFriends.removeFriend(friend.friend_id);
            await loadFriends();
          } catch (error) {
            remove.disabled = false;
            toast(errorText(error), true);
          }
        });

        friendList.appendChild(
          personRow(profiles[friend.friend_id], [remove])
        );
      });

      if (friends.length === 0) {
        friendList.appendChild(emptyLine("noFriends"));
      }

      state.loaded.friends = true;
    } catch (error) {
      toast(errorText(error), true);
    }
  }

  function searchActions(profile, repaint) {
    const relation = state.relations[profile.id];

    if (!relation) {
      return [
        button("btn btn-primary", "addFriend", async function () {
          this.disabled = true;

          try {
            const created = await window.ComeHereFriends.sendRequest(
              profile.id
            );
            state.relations[profile.id] = {
              id: created.id,
              state: "sent"
            };
            repaint();
          } catch (error) {
            this.disabled = false;
            toast(errorText(error), true);
          }
        })
      ];
    }

    if (relation.state === "sent") {
      return [
        button("btn btn-outline", "cancelRequest", async function () {
          this.disabled = true;

          try {
            await window.ComeHereFriends.cancelRequest(profile.id);
            delete state.relations[profile.id];
            repaint();
          } catch (error) {
            this.disabled = false;
            toast(errorText(error), true);
          }
        })
      ];
    }

    if (relation.state === "received") {
      return [
        button("btn btn-primary", "accept", async function () {
          this.disabled = true;

          try {
            await window.ComeHereFriends.acceptRequest(relation.id);
            await loadFriends();
            repaint();
          } catch (error) {
            this.disabled = false;
            toast(errorText(error), true);
          }
        })
      ];
    }

    const label = el("span", "text-muted small-text", t("areFriends"));
    label.setAttribute("data-i18n", "areFriends");

    return [label];
  }

  let lastResults = [];

  function paintSearchResults() {
    const box = $("searchResults");
    box.replaceChildren();

    lastResults.forEach((profile) => {
      box.appendChild(
        personRow(profile, searchActions(profile, paintSearchResults))
      );
    });
  }

  $("searchForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const box = $("searchResults");
    const query = $("searchInput").value;

    try {
      if (!state.loaded.friends) await loadFriends();

      lastResults = await window.ComeHereProfile.search(query);

      if (lastResults.length === 0) {
        box.replaceChildren(emptyLine("noResults"));
        return;
      }

      paintSearchResults();
    } catch (error) {
      toast(errorText(error), true);
    }
  });

  /* ---------- profile ---------- */

  let selectedAvatar = null;
  let avatarPreviewUrl = null;

  function fillProfileForm() {
    const profile = state.profile || {};

    $("profileName").value = profile.full_name || "";
    $("profileUsername").value = profile.username || "";
    $("profileBio").value = profile.bio || "";
    $("profileAvatar").src =
      safeHttps(profile.avatar_url) ||
      placeholderAvatar(displayName(profile));
  }

  $("avatarFile").addEventListener("change", (event) => {
    const file = event.target.files[0];

    if (avatarPreviewUrl) {
      URL.revokeObjectURL(avatarPreviewUrl);
      avatarPreviewUrl = null;
    }

    selectedAvatar = null;

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast(t("errorGeneric"), true);
      event.target.value = "";
      return;
    }

    selectedAvatar = file;
    avatarPreviewUrl = URL.createObjectURL(file);
    $("profileAvatar").src = avatarPreviewUrl;
  });

  $("profileForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const save = $("profileSave");
    save.disabled = true;

    const oldAvatar = state.profile && state.profile.avatar_url;

    try {
      const changes = {
        full_name: $("profileName").value.trim(),
        username: $("profileUsername").value.trim() || null,
        bio: $("profileBio").value.trim()
      };

      let uploaded = null;

      if (selectedAvatar) {
        uploaded = await window.ComeHereStorage.upload(selectedAvatar);
        changes.avatar_url = uploaded.media_url;
      }

      try {
        state.profile = await window.ComeHereProfile.save(changes);
      } catch (saveError) {
        if (uploaded) {
          try {
            await window.ComeHereStorage.delete(uploaded.path);
          } catch (cleanupError) {
            console.warn(cleanupError);
          }
        }

        throw saveError;
      }

      if (uploaded && oldAvatar) await deleteMediaFile(oldAvatar);

      selectedAvatar = null;
      $("avatarFile").value = "";
      fillProfileForm();

      toast(t("saved"));
    } catch (error) {
      toast(errorText(error), true);
    } finally {
      save.disabled = false;
    }
  });

  /* ---------- profile that must exist ---------- */

  async function ensureProfile() {
    let profile = await window.ComeHereProfile.get();

    if (profile) return profile;

    // The database trigger (profiles_public.sql) normally does this.
    // This is the fallback for accounts created before it existed
    // and for Google sign-in.
    const meta = state.user.user_metadata || {};
    const base = {};

    const fullName = meta.full_name || meta.name;
    if (fullName) base.full_name = fullName;

    if (meta.date_of_birth) base.date_of_birth = meta.date_of_birth;

    const picture = safeHttps(meta.avatar_url || meta.picture);
    if (picture) base.avatar_url = picture;

    try {
      return await window.ComeHereProfile.save(
        meta.username ? { ...base, username: meta.username } : base
      );
    } catch (error) {
      // Username problem: save the rest without it
      return window.ComeHereProfile.save(base);
    }
  }

  /* ---------- tabs ---------- */

  function showTab(name) {
    document.querySelectorAll(".nav-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.getAttribute("data-tab") === name);
    });

    document.querySelectorAll(".home-main > .panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === "panel-" + name);
    });

    if (name === "reels" && !state.loaded.reels) {
      state.loaded.reels = true;
      reelsList.reload();
    }

    if (name === "friends" && !state.loaded.friends) {
      loadFriends();
    }

    if (name === "profile" && !state.loaded.profile) {
      state.loaded.profile = true;
      loadMyPosts();
    }
  }

  document.querySelectorAll(".nav-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      showTab(tab.getAttribute("data-tab"));
    });
  });

  /* ---------- log out ---------- */

  $("logoutButton").addEventListener("click", async () => {
    try {
      await window.ComeHereAuth.logout();
    } catch (error) {
      console.warn(error);
    }

    window.location.replace("index.html");
  });

  /* ---------- start ---------- */

  async function start() {
    if (!window.isComeHereSupabaseReady || !window.comeHereSupabase) {
      toast("Supabase is not connected. Check supabase.js.", true);
      return;
    }

    const session = await window.ComeHereAuth.getSession();

    if (!session) {
      window.location.replace("index.html");
      return;
    }

    state.user = session.user;

    window.ComeHereAuth.onAuthChange((event) => {
      if (event === "SIGNED_OUT") {
        window.location.replace("index.html");
      }
    });

    try {
      state.profile = await ensureProfile();
    } catch (error) {
      toast(errorText(error), true);
    }

    fillProfileForm();
    await feedList.reload();
  }

  start().catch((error) => {
    console.error(error);
    toast(errorText(error), true);
  });

})();
