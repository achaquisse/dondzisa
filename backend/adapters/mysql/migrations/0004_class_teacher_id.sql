ALTER TABLE classes ADD COLUMN teacher_id VARCHAR(60) NOT NULL DEFAULT '';
UPDATE classes c
JOIN (
    SELECT ucr.centre_id, u.name, MIN(u.id) AS user_id
    FROM users u
    JOIN user_centre_roles ucr ON ucr.owner_id = u.id
    WHERE ucr.role IN ('professor', 'gestor')
    GROUP BY ucr.centre_id, u.name
    HAVING COUNT(DISTINCT u.id) = 1
) teachers ON teachers.centre_id = c.centre_id AND teachers.name = c.teacher_name
SET c.teacher_id = teachers.user_id;
