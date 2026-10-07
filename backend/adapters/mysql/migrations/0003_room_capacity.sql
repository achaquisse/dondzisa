ALTER TABLE rooms ADD COLUMN capacity INT NULL;
UPDATE rooms r
JOIN (
    SELECT centre_id, room, MAX(capacity) AS capacity
    FROM classes
    WHERE capacity IS NOT NULL
    GROUP BY centre_id, room
) c ON c.centre_id = r.centre_id AND c.room = r.name
SET r.capacity = c.capacity;
