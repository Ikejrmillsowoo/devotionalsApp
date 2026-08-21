ALTER TABLE users
  ADD COLUMN firebase_uid TEXT UNIQUE,
  ADD COLUMN display_name TEXT;
