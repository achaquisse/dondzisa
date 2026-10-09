CREATE TABLE IF NOT EXISTS attendance_history (
    centre_id VARCHAR(40) NOT NULL,
    student_id VARCHAR(60) NOT NULL,
    class_id VARCHAR(60) NOT NULL,
    date DATE NOT NULL,
    status VARCHAR(1) NOT NULL,
    PRIMARY KEY (centre_id, student_id, class_id, date),
    KEY attendance_history_student_date (centre_id, student_id, date, class_id),
    CONSTRAINT attendance_history_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT attendance_history_student FOREIGN KEY (centre_id, student_id) REFERENCES students (centre_id, id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT attendance_history_class FOREIGN KEY (centre_id, class_id) REFERENCES classes (centre_id, id) ON DELETE CASCADE ON UPDATE CASCADE
);
