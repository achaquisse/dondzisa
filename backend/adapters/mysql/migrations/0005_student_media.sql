CREATE TABLE IF NOT EXISTS student_photos (
    centre_id VARCHAR(40) NOT NULL,
    student_id VARCHAR(60) NOT NULL,
    data MEDIUMBLOB NOT NULL,
    content_type VARCHAR(32) NOT NULL,
    PRIMARY KEY (centre_id, student_id),
    CONSTRAINT student_photos_student FOREIGN KEY (centre_id, student_id) REFERENCES students (centre_id, id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS student_document_images (
    centre_id VARCHAR(40) NOT NULL,
    student_id VARCHAR(60) NOT NULL,
    document_id VARCHAR(40) NOT NULL,
    data MEDIUMBLOB NOT NULL,
    content_type VARCHAR(32) NOT NULL,
    PRIMARY KEY (centre_id, student_id, document_id),
    CONSTRAINT student_document_images_student FOREIGN KEY (centre_id, student_id) REFERENCES students (centre_id, id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT student_document_images_metadata FOREIGN KEY (centre_id, student_id) REFERENCES student_documents (centre_id, id) ON DELETE CASCADE ON UPDATE CASCADE
);
