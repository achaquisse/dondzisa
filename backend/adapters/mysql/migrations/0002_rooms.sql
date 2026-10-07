CREATE TABLE IF NOT EXISTS rooms (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(60) NOT NULL,
    name VARCHAR(60) NOT NULL,
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY rooms_seq (seq),
    CONSTRAINT rooms_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);
