CREATE TABLE rooms (
  id TEXT PRIMARY KEY, revision INTEGER NOT NULL, expires INTEGER NOT NULL,
  state TEXT NOT NULL, changeset TEXT NOT NULL DEFAULT '[]'
);
CREATE INDEX room_expiry ON rooms(expires);
CREATE TABLE ratings (id TEXT PRIMARY KEY, points INTEGER NOT NULL, stats TEXT NOT NULL);
CREATE INDEX standings ON ratings(points DESC, id DESC);

-- The guarded room update and both ratings commit as one SQL statement.
CREATE TRIGGER settle AFTER UPDATE ON rooms WHEN NEW.changeset <> '[]'
BEGIN
  INSERT INTO ratings(id, points, stats)
  SELECT json_extract(value,'$.id'), json_extract(value,'$.next.points'), json_extract(value,'$.next')
  FROM json_each(NEW.changeset) WHERE true
  ON CONFLICT(id) DO UPDATE SET points=excluded.points, stats=excluded.stats;
END;
