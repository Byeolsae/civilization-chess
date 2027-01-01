ALTER TABLE ranked_queue ADD COLUMN region TEXT NOT NULL DEFAULT 'east'
  CHECK (region IN ('east','sea','na','sa','eu','oc','mea'));
ALTER TABLE ranked_queue ADD COLUMN expand INTEGER NOT NULL DEFAULT 1 CHECK (expand IN (0,1));
CREATE INDEX queue_regional ON ranked_queue(region,points,started) WHERE room IS NULL;
