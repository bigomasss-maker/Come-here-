/* COME HERE — app screen text.
   English is complete. Other languages fall back to English per key until
   a native speaker adds them here (add a new block like `fr: {...}`). */
(function () {
  "use strict";

  const TEXT = {
    en: {
      home: "Home", reels: "Reels", create: "Create", chat: "Chat", settings: "Settings",
      search: "Search", searchPeople: "Search by username", noResults: "No one found.",
      addFriends: "Friends", notifications: "Notifications", nothingYet: "Nothing here yet.",
      status: "Status", yourStatus: "Your status", addStatus: "Add status",
      post: "Post", reel: "Reel", newPost: "New post", newReel: "New Reel",
      whatsOnMind: "What is on your mind?", choosePhoto: "Choose photo or video", chooseVideo: "Choose video",
      publish: "Publish", cancel: "Cancel", close: "Close", delete: "Delete", save: "Save", back: "Back",
      privacy: "Who can see this", everyone: "Everyone", friends: "Friends", onlyMe: "Only me",
      allowComments: "Allow comments", allowLikes: "Allow likes", allowDownloads: "Allow downloads", allowSharing: "Allow sharing",
      like: "Like", comment: "Comment", share: "Share", download: "Download",
      comments: "Comments", writeComment: "Write a comment…", send: "Send", noComments: "No comments yet.",
      commentsOff: "Comments are turned off.", linkCopied: "Link copied.",
      uploading: "Uploading…", posted: "Published.", failed: "Something went wrong. Try again.",
      loading: "Loading…", feedEmpty: "No posts yet. Add friends or share your first post.", reelsEmpty: "No Reels yet.",
      add: "Add", requested: "Requested", friendsLabel: "Friends", accept: "Accept", decline: "Decline",
      cancelRequest: "Cancel request", holdToAdd: "Hold 3 seconds to add", confirmAdd: "Send a friend request to @{u}?",
      confirmUnfriend: "Remove @{u}? Your whole conversation will be deleted for both of you.",
      unfriend: "Unfriend", requests: "Requests", myFriends: "My friends", noFriends: "No friends yet.",
      noRequests: "No requests.", message: "Message", typeMessage: "Type a message…",
      noChats: "No chats yet. Make a friend first.", noMessages: "Say hello.",
      nFriendRequest: "sent you a friend request", nFriendAccept: "accepted your friend request",
      nMessage: "sent you a message", nLike: "liked your post", nComment: "commented on your post",
      nStatus: "added a new status", markAllRead: "Mark all as read", someone: "Someone",
      editProfile: "Edit profile", language: "Language", theme: "Theme", defaultPrivacy: "Default privacy for new posts",
      holdSetting: "Hold 3 seconds before sending a friend request", logout: "Log out",
      deletePost: "Delete this post?", deleteStatus: "Delete this status?", expiresIn: "left", you: "You",
      justNow: "now", noMedia: "Could not load media."
    }
  };

  function t(key, vars) {
    const lang = (window.ComeHereLanguage && window.ComeHereLanguage.current()) || "en";
    let s = (TEXT[lang] && TEXT[lang][key]) || TEXT.en[key] || key;
    if (vars) Object.keys(vars).forEach((k) => { s = s.replace("{" + k + "}", vars[k]); });
    return s;
  }

  window.ComeHereText = { t: t, dictionary: TEXT };
})();
