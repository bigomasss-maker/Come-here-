# Come Here

A social app in plain HTML, CSS and JavaScript on Supabase
(Authentication, PostgreSQL, Storage).

## Status

| Series | Topic | State |
| --- | --- | --- |
| 1 | Audit and foundation | done |
| 2 | Authentication and profiles | done, tested on a mock backend |
| 3-7 | Home and Status, Posts and Reels, Friends, Chat, Notifications, Settings | written, tested on a mock database and mock backend, **not yet run on the live Supabase project** |
| 8 | Final testing on the live project | open (needs you: run the SQL, then try the app) |

## Pages and scripts

| File | Purpose |
| --- | --- |
| `index.html`, `signup.html`, `reset.html` | Log in, create account, new password |
| `profile.html` | Edit profile (name, username, bio, picture) |
| `home.html` + `home.css` + `home.js` | The app: Home (Status + feed), Reels, Create, Chat, Settings; header with search, friends and notifications |
| `posts.js`, `feed.js`, `likes.js`, `comments.js` | Posts and Reels (table `videos`) |
| `friends.js`, `chat.js`, `status.js`, `notifications.js` | Friends, private chat, 24-hour Status, notifications |
| `ui.js`, `app-text.js` | Helpers and screen text (English complete; other languages fall back to English until translated) |

## Database: read before running any SQL

The live database does **not** match the older SQL files in the root of
this repository. Do **not** run these: `database.sql`, `posts.sql`,
`likes.sql`, `comments.sql`, `friends.sql`, `storage.sql`. They describe
tables and a public bucket the live project does not use and some rules
are too open. They are kept only for history and can be deleted.

Run these by hand in the Supabase SQL Editor, in order, after reading
them. Each is one transaction (all or nothing) and safe to run again:

1. `migrations/001_auth_profiles.sql`: profile creation, username check, profile rules, avatars bucket.
2. `migrations/002_content_privacy.sql`: Everyone / Friends / Only me, allow comments / likes, 24-hour Status, storage rules for `videos` and `story-media`. **Replaces** all existing access rules on `videos`, `likes`, `comments`, `stories`.
3. `migrations/003_friends_chat_notifications.sql`: friend functions, chat rules, notifications. **Replaces** all existing access rules on `friend_requests`, `friendships`, `messages`.

Assumptions to check against your database (section 0 of each file has
read-only queries): `friend_requests.status` uses `pending`, `accepted`,
`declined`; `videos.visibility` uses `everyone`, `friends`, `only_me`
(old `public`/`private` values are converted).

Behaviour worth knowing:
- Names and pictures are shown only to the owner and accepted friends; search shows usernames only.
- Friend changes happen only through database functions, never directly from the browser.
- Unfriending permanently deletes the conversation for both people.
- Chat and notifications refresh by polling (about 4 s and 30 s), not Realtime.
- "Sharing" shares the app link only; private posts stay private.

## Supabase settings

- Authentication → URL Configuration: add your site address and
  `/home.html` and `/reset.html` to the redirect URLs.
- Authentication → Providers → Google: turn on if you want Google login.
- If "Confirm email" is on, a picture chosen on the sign-up page is not
  uploaded (nobody is signed in yet). It can be added from Edit Profile.

`supabase.js` holds the project URL and the publishable key, which is meant
to be public. Never put the service-role key in this repository.

## Running locally

```bash
python3 -m http.server 8000
```

Open <http://localhost:8000>.

## Language

`language.js` has 20 languages. Kirundi (`rn`) and Kinyarwanda (`rw`) are
separate. Login and sign-up are translated; `profile.html` and the app
screens (`app-text.js`) are English until native speakers add text.
