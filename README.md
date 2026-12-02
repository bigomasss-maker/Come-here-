# Come Here

A social app built with plain HTML, CSS and JavaScript on top of Supabase.
Members can sign up, post text, photos and video Reels, like and comment,
add friends and edit their profile. It supports 20 languages for the
login screens and 5 colour themes.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Log in (email + password, Google, forgot password) |
| `signup.html` | Create an account |
| `reset.html` | Choose a new password after the reset email |
| `home.html` | The app: Home feed, Reels, Friends, Profile |

## Setting up Supabase

Run these files **in this order** in the Supabase **SQL Editor**:

1. `database.sql` – profiles table
2. `profiles_public.sql` – creates a profile at signup, public profile view, username check
3. `posts.sql`
4. `storage.sql` – media bucket and rules
5. `likes.sql`
6. `comments.sql`
7. `friends.sql`

Then in the Supabase dashboard:

- **Authentication → URL Configuration**: add your site address to
  *Site URL* and *Redirect URLs* (include `/home.html` and `/reset.html`).
- **Authentication → Providers → Google**: turn on and add your Google keys
  if you want "Continue with Google".
- **Authentication → Providers → Email**: if "Confirm email" is on, new
  members must click the email link before they can log in. A profile photo
  chosen on the signup page is only uploaded when the member is signed in
  straight away; otherwise they can add it from the Profile tab.

`supabase.js` holds the project URL and the *publishable* key. That key is
meant to be public; your data is protected by the row level security rules
in the SQL files.

## Running locally

The pages must be served over `http://`, not opened as files:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Files

- `supabase.js` – connects to Supabase
- `auth.js`, `profile.js`, `posts.js`, `feed.js`, `likes.js`, `comments.js`,
  `friends.js`, `storage.js` – one module per feature
- `home.js` – draws the home screen using those modules
- `language.js`, `home-text.js` – translations (home screen words are
  written in English and Kinyarwanda/Kirundi; other languages show English
  for those words until translated)
- `theme.js`, `style.css`, `home.css` – colours and layout
