/* ==========================================
   COME HERE — HOME PAGE TEXT
   Adds the words used by home.html to the
   language system (language.js must load first).

   English and Kinyarwanda are written here.
   Kirundi uses the Kinyarwanda words because the
   two languages are very close. Every other
   language shows English for these words until
   translations are added below.

   To add a language, copy the "en" block, change
   the code (for example "sw") and translate it.
   ========================================== */

(function () {
  "use strict";

  if (typeof COME_HERE_LANGUAGES === "undefined") {
    console.warn("Come Here: load language.js before home-text.js");
    return;
  }

  const en = {
    navHome: "Home",
    navReels: "Reels",
    navFriends: "Friends",
    navProfile: "Profile",
    logout: "Log out",

    whatsOnMind: "What's on your mind?",
    typePost: "Post",
    typeReel: "Reel",
    addMedia: "Add photo or video",
    publish: "Publish",
    publishing: "Publishing...",
    published: "Published.",
    reelNeedsVideo: "A Reel must have a video.",

    filterAll: "All",
    filterPosts: "Posts",
    filterReels: "Reels",
    noPosts: "Nothing here yet. Be the first to post!",
    loadMore: "Show more",

    like: "Like",
    comment: "Comment",
    comments: "Comments",
    writeComment: "Write a comment...",
    send: "Send",
    delete: "Delete",
    confirmDeletePost: "Delete this post?",
    confirmDeleteComment: "Delete this comment?",
    noComments: "No comments yet.",
    justNow: "just now",

    searchMembers: "Find people",
    searchPlaceholder: "Type a name or username",
    addFriend: "Add friend",
    requestSent: "Request sent",
    cancelRequest: "Cancel",
    accept: "Accept",
    decline: "Decline",
    areFriends: "Friends",
    friendRequests: "Friend requests",
    noRequests: "No requests right now.",
    yourFriends: "Your friends",
    noFriends: "You have no friends yet. Search above to find people.",
    removeFriend: "Remove",
    confirmRemoveFriend: "Remove this friend?",
    noResults: "No one found.",

    editProfile: "Edit profile",
    changePhoto: "Change photo",
    saveProfile: "Save changes",
    saved: "Saved.",
    bio: "About you",
    bioPlaceholder: "Write something about yourself",
    myPosts: "My posts",
    member: "Member",

    loading: "Loading...",
    errorGeneric: "Something went wrong. Please try again.",
    notConnected: "Run profiles_public.sql in Supabase to show names and photos."
  };

  const rw = {
    navHome: "Ahabanza",
    navReels: "Reels",
    navFriends: "Inshuti",
    navProfile: "Umwirondoro",
    logout: "Sohoka",

    whatsOnMind: "Utekereza iki?",
    typePost: "Ubutumwa",
    typeReel: "Reel",
    addMedia: "Ongeraho ifoto cyangwa video",
    publish: "Tangaza",
    publishing: "Turimo gutangaza...",
    published: "Byatangajwe.",
    reelNeedsVideo: "Reel igomba kuba ifite video.",

    filterAll: "Byose",
    filterPosts: "Ubutumwa",
    filterReels: "Reels",
    noPosts: "Nta kintu kirimo ubu. Ba uwa mbere utangaza!",
    loadMore: "Erekana ibindi",

    like: "Kunda",
    comment: "Tanga igitekerezo",
    comments: "Ibitekerezo",
    writeComment: "Andika igitekerezo...",
    send: "Ohereza",
    delete: "Siba",
    confirmDeletePost: "Wemeza gusiba ubu butumwa?",
    confirmDeleteComment: "Wemeza gusiba iki gitekerezo?",
    noComments: "Nta bitekerezo bihari.",
    justNow: "ubu nyine",

    searchMembers: "Shakisha abantu",
    searchPlaceholder: "Andika izina cyangwa username",
    addFriend: "Ongeraho inshuti",
    requestSent: "Ubusabe bwoherejwe",
    cancelRequest: "Kuraho",
    accept: "Emera",
    decline: "Anga",
    areFriends: "Inshuti",
    friendRequests: "Ubusabe bw'ubucuti",
    noRequests: "Nta busabe buhari ubu.",
    yourFriends: "Inshuti zawe",
    noFriends: "Nta nshuti ufite ubu. Shakisha hejuru urebe abantu.",
    removeFriend: "Kuraho",
    confirmRemoveFriend: "Wemeza gukura uyu muntu mu nshuti?",
    noResults: "Nta muntu ubonetse.",

    editProfile: "Hindura umwirondoro",
    changePhoto: "Hindura ifoto",
    saveProfile: "Bika impinduka",
    saved: "Byabitswe.",
    bio: "Ibyerekeye wowe",
    bioPlaceholder: "Andika ibyawe bike",
    myPosts: "Ubutumwa bwanjye",
    member: "Umunyamuryango",

    loading: "Tegereza...",
    errorGeneric: "Hari ikitagenze neza. Ongera ugerageze.",
    notConnected: "Koresha profiles_public.sql muri Supabase kugira ngo amazina n'amafoto bigaragare."
  };

  Object.assign(COME_HERE_LANGUAGES.en, en);

  if (COME_HERE_LANGUAGES.rw) {
    Object.assign(COME_HERE_LANGUAGES.rw, rw);
  }

  if (COME_HERE_LANGUAGES.rn) {
    Object.assign(COME_HERE_LANGUAGES.rn, rw);
  }

})();
