# Come Here

A social app in plain HTML, CSS and JavaScript on Supabase
(Authentication, PostgreSQL, Storage).

## Status

| Series | Topic | State |
| --- | --- | --- |
| 1 | Audit and foundation | done |
| 2 | Authentication and profiles | **this branch** |
| 3–8 | Home and Status, Posts and Reels, Friends, Chat, Notifications and Settings, Testing | not started |

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Log in (email, Google, forgot password) |
| `signup.html` | Create an account |
| `reset.html` | Choose a new password after the reset email |
| `profile.html` | Edit profile (name, username, bio, picture) |
| `home.html` | **Temporary** page for Series 2. Replaced in Series 3. |

## Database: read before running any SQL

The live database does **not** match the older SQL files in the root
of this repository. Do **not** run these: `database.sql`, `posts.sql`,
`likes.sql`, `comments.sql`, `friends.sql`, `storage.sql`.
They describe tables and a public storage bucket that the live project
does not use, and some of their access rules are too open. They stay in
the repository only until they are replaced (Series 4 and 5).

The live tables (from the project brief) are `profiles`, `videos`,
`likes`, `comments`, `friend_requests`, `friendships`, `messages`,
`stories`, with private buckets `avatars`, `videos`, `story-media`.
`profiles` uses `user_id`, `display_name`, `avatar_path`, `username`,
`bio`, `updated_at`.

New changes go in `migrations/`, are additive, and are run by hand in the
Supabase SQL Editor after you have read them.

### Series 2 migration

`migrations/001_auth_profiles.sql`

1. Check section 0 of the file against your database.
2. Run the file once. It is safe to run again.

It adds: automatic profile creation for new accounts (can never block
sign-up), `username_available()` for the sign-up page, "own row" rules on
`profiles`, and rules for the private `avatars` bucket.

Until it is run the app still works: the profile is created by the page
on first visit, and the username check is skipped (the database UNIQUE
rule still stops duplicates). Picture upload to `avatars` needs the storage
rules, so run the migration before testing pictures.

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

`language.js` has 17 languages. Kirundi (`rn`) and Kinyarwanda (`rw`) are
separate. `profile.html` and `home.html` are in English until the settings
and translation work in Series 7.
