CREATE TABLE ranked_queue (
  player TEXT PRIMARY KEY,
  ticket TEXT NOT NULL UNIQUE,
  points INTEGER NOT NULL,
  started INTEGER NOT NULL,
  until_ms INTEGER NOT NULL,
  room TEXT
);
CREATE INDEX queue_expiry ON ranked_queue(until_ms);
CREATE INDEX queue_waiting ON ranked_queue(points,started) WHERE room IS NULL;
