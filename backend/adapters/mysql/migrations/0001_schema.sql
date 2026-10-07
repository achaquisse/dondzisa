CREATE TABLE IF NOT EXISTS centres (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    id VARCHAR(40) NOT NULL,
    name VARCHAR(80) NOT NULL DEFAULT '',
    initials VARCHAR(4) NOT NULL DEFAULT '',
    city VARCHAR(80) NOT NULL DEFAULT '',
    plan VARCHAR(8) NOT NULL DEFAULT '',
    address VARCHAR(160) NOT NULL DEFAULT '',
    tax_id VARCHAR(20) NOT NULL DEFAULT '',
    phone VARCHAR(20) NOT NULL DEFAULT '',
    email VARCHAR(120) NOT NULL DEFAULT '',
    enrolment_fee_amount DECIMAL(12, 2) NULL,
    enrolment_fee_currency CHAR(3) NULL,
    status VARCHAR(10) NOT NULL DEFAULT '',
    student_count INT NULL,
    class_count INT NULL,
    user_count INT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY centres_seq (seq)
);

CREATE TABLE IF NOT EXISTS roles (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    id VARCHAR(10) NOT NULL,
    name VARCHAR(40) NOT NULL DEFAULT '',
    description VARCHAR(160) NOT NULL DEFAULT '',
    built_in BOOLEAN NOT NULL DEFAULT FALSE,
    colour_index INT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY roles_seq (seq)
);

CREATE TABLE IF NOT EXISTS role_permissions (
    owner_id VARCHAR(10) NOT NULL,
    position INT NOT NULL,
    module VARCHAR(40) NOT NULL,
    level VARCHAR(4) NOT NULL,
    PRIMARY KEY (owner_id, position),
    CONSTRAINT role_permissions_owner FOREIGN KEY (owner_id) REFERENCES roles (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS users (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    id VARCHAR(60) NOT NULL,
    name VARCHAR(120) NOT NULL DEFAULT '',
    email VARCHAR(120) NOT NULL DEFAULT '',
    phone VARCHAR(20) NOT NULL DEFAULT '',
    status VARCHAR(10) NOT NULL DEFAULT '',
    mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    sign_in_method VARCHAR(20) NOT NULL DEFAULT '',
    last_seen_label VARCHAR(60) NOT NULL DEFAULT '',
    created_label VARCHAR(60) NOT NULL DEFAULT '',
    password_changed_label VARCHAR(60) NOT NULL DEFAULT '',
    PRIMARY KEY (id),
    UNIQUE KEY users_seq (seq),
    UNIQUE KEY users_email (email)
);

CREATE TABLE IF NOT EXISTS user_centre_roles (
    owner_id VARCHAR(60) NOT NULL,
    position INT NOT NULL,
    centre_id VARCHAR(40) NOT NULL,
    role VARCHAR(10) NOT NULL,
    PRIMARY KEY (owner_id, position),
    KEY user_centre_roles_centre (centre_id),
    CONSTRAINT user_centre_roles_owner FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT user_centre_roles_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS sign_ins (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    id VARCHAR(60) NOT NULL,
    user_id VARCHAR(60) NOT NULL DEFAULT '',
    user_name VARCHAR(120) NOT NULL DEFAULT '',
    email VARCHAR(120) NOT NULL DEFAULT '',
    signed_in_at DATETIME NULL,
    token_fingerprint CHAR(64) NOT NULL,
    token_issued_at DATETIME NULL,
    token_expires_at DATETIME NULL,
    PRIMARY KEY (id),
    UNIQUE KEY sign_ins_seq (seq),
    UNIQUE KEY sign_ins_fingerprint (token_fingerprint)
);

CREATE TABLE IF NOT EXISTS user_invitations (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(60) NOT NULL,
    email VARCHAR(120) NOT NULL DEFAULT '',
    name VARCHAR(120) NOT NULL DEFAULT '',
    role_id VARCHAR(10) NOT NULL DEFAULT '',
    sent_label VARCHAR(60) NOT NULL DEFAULT '',
    invited_by_name VARCHAR(120) NOT NULL DEFAULT '',
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY user_invitations_seq (seq),
    CONSTRAINT user_invitations_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS audit_events (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(60) NOT NULL,
    occurred_at DATETIME NULL,
    user_name VARCHAR(120) NOT NULL DEFAULT '',
    action VARCHAR(10) NOT NULL DEFAULT '',
    module_label VARCHAR(60) NOT NULL DEFAULT '',
    description VARCHAR(500) NOT NULL DEFAULT '',
    value_before VARCHAR(500) NOT NULL DEFAULT '',
    value_after VARCHAR(500) NOT NULL DEFAULT '',
    ip_address VARCHAR(45) NOT NULL DEFAULT '',
    device_label VARCHAR(60) NOT NULL DEFAULT '',
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY audit_events_seq (seq),
    KEY audit_events_centre (centre_id)
);

CREATE TABLE IF NOT EXISTS courses (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(60) NOT NULL,
    name VARCHAR(120) NOT NULL DEFAULT '',
    price_amount DECIMAL(12, 2) NULL,
    price_currency CHAR(3) NULL,
    price_unit_label VARCHAR(60) NOT NULL DEFAULT '',
    duration_label VARCHAR(60) NOT NULL DEFAULT '',
    levels_label VARCHAR(120) NOT NULL DEFAULT '',
    icon VARCHAR(60) NOT NULL DEFAULT '',
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY courses_seq (seq),
    CONSTRAINT courses_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS classes (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(60) NOT NULL,
    name VARCHAR(120) NOT NULL DEFAULT '',
    course_id VARCHAR(60) NOT NULL DEFAULT '',
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    start_date DATE NULL,
    end_date DATE NULL,
    time_slot_label VARCHAR(60) NOT NULL DEFAULT '',
    weekdays_label VARCHAR(60) NOT NULL DEFAULT '',
    teacher_name VARCHAR(120) NOT NULL DEFAULT '',
    room VARCHAR(60) NOT NULL DEFAULT '',
    capacity INT NULL,
    enrolled_count INT NULL,
    start_label VARCHAR(60) NOT NULL DEFAULT '',
    end_label VARCHAR(60) NOT NULL DEFAULT '',
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY classes_seq (seq),
    CONSTRAINT classes_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS students (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(60) NOT NULL,
    name VARCHAR(120) NOT NULL DEFAULT '',
    code VARCHAR(20) NOT NULL DEFAULT '',
    gender VARCHAR(1) NOT NULL DEFAULT '',
    birth_date DATE NULL,
    phone VARCHAR(20) NOT NULL DEFAULT '',
    email VARCHAR(120) NOT NULL DEFAULT '',
    address VARCHAR(160) NOT NULL DEFAULT '',
    identity_document_number VARCHAR(20) NOT NULL DEFAULT '',
    status VARCHAR(10) NOT NULL DEFAULT '',
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY students_seq (seq),
    CONSTRAINT students_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS student_classes (
    centre_id VARCHAR(40) NOT NULL,
    owner_id VARCHAR(60) NOT NULL,
    position INT NOT NULL,
    class_id VARCHAR(60) NOT NULL,
    PRIMARY KEY (centre_id, owner_id, position),
    CONSTRAINT student_classes_owner FOREIGN KEY (centre_id, owner_id) REFERENCES students (centre_id, id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS expenses (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(60) NOT NULL,
    title VARCHAR(120) NOT NULL DEFAULT '',
    category VARCHAR(10) NOT NULL DEFAULT '',
    supplier VARCHAR(120) NOT NULL DEFAULT '',
    amount_amount DECIMAL(12, 2) NULL,
    amount_currency CHAR(3) NULL,
    due_date DATE NULL,
    paid_date DATE NULL,
    payment_method VARCHAR(20) NOT NULL DEFAULT '',
    reference VARCHAR(60) NOT NULL DEFAULT '',
    recurring_expense_id VARCHAR(60) NULL,
    status VARCHAR(10) NOT NULL DEFAULT '',
    reason VARCHAR(500) NOT NULL DEFAULT '',
    note VARCHAR(500) NOT NULL DEFAULT '',
    notes VARCHAR(1000) NOT NULL DEFAULT '',
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY expenses_seq (seq),
    CONSTRAINT expenses_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS expense_documents (
    centre_id VARCHAR(40) NOT NULL,
    owner_id VARCHAR(60) NOT NULL,
    position INT NOT NULL,
    document_id VARCHAR(40) NOT NULL DEFAULT '',
    name VARCHAR(255) NOT NULL DEFAULT '',
    size VARCHAR(20) NOT NULL DEFAULT '',
    PRIMARY KEY (centre_id, owner_id, position),
    CONSTRAINT expense_documents_owner FOREIGN KEY (centre_id, owner_id) REFERENCES expenses (centre_id, id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS recurring_expenses (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(60) NOT NULL,
    title VARCHAR(120) NOT NULL DEFAULT '',
    category VARCHAR(10) NOT NULL DEFAULT '',
    supplier VARCHAR(120) NOT NULL DEFAULT '',
    amount_amount DECIMAL(12, 2) NULL,
    amount_currency CHAR(3) NULL,
    day_of_month INT NULL,
    payment_method VARCHAR(20) NOT NULL DEFAULT '',
    variable_amount BOOLEAN NOT NULL DEFAULT FALSE,
    start_month INT NULL,
    active BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY recurring_expenses_seq (seq),
    CONSTRAINT recurring_expenses_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS student_enrollments (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(60) NOT NULL,
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY student_enrollments_seq (seq),
    CONSTRAINT student_enrollments_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS student_enrollment_entries (
    centre_id VARCHAR(40) NOT NULL,
    owner_id VARCHAR(60) NOT NULL,
    position INT NOT NULL,
    class_id VARCHAR(60) NOT NULL DEFAULT '',
    status VARCHAR(10) NOT NULL DEFAULT '',
    status_date_label VARCHAR(60) NOT NULL DEFAULT '',
    reason VARCHAR(500) NOT NULL DEFAULT '',
    transferred_from_label VARCHAR(120) NOT NULL DEFAULT '',
    transfer_date_label VARCHAR(60) NOT NULL DEFAULT '',
    PRIMARY KEY (centre_id, owner_id, position),
    CONSTRAINT student_enrollment_entries_owner FOREIGN KEY (centre_id, owner_id) REFERENCES student_enrollments (centre_id, id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS attendance_marks (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(120) NOT NULL,
    status VARCHAR(1) NOT NULL DEFAULT '',
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY attendance_marks_seq (seq),
    CONSTRAINT attendance_marks_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS grade_entries (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(120) NOT NULL,
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY grade_entries_seq (seq),
    CONSTRAINT grade_entries_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS grade_entry_scores (
    centre_id VARCHAR(40) NOT NULL,
    owner_id VARCHAR(120) NOT NULL,
    position INT NOT NULL,
    score_key VARCHAR(40) NOT NULL,
    value JSON NOT NULL,
    PRIMARY KEY (centre_id, owner_id, position),
    CONSTRAINT grade_entry_scores_owner FOREIGN KEY (centre_id, owner_id) REFERENCES grade_entries (centre_id, id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS continuous_assessments (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(120) NOT NULL,
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY continuous_assessments_seq (seq),
    CONSTRAINT continuous_assessments_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS continuous_assessment_scores (
    centre_id VARCHAR(40) NOT NULL,
    owner_id VARCHAR(120) NOT NULL,
    position INT NOT NULL,
    score_key VARCHAR(40) NOT NULL,
    value JSON NOT NULL,
    PRIMARY KEY (centre_id, owner_id, position),
    CONSTRAINT continuous_assessment_scores_owner FOREIGN KEY (centre_id, owner_id) REFERENCES continuous_assessments (centre_id, id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS exam_grades (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(120) NOT NULL,
    grade_number DOUBLE NULL,
    grade_text VARCHAR(20) NULL,
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY exam_grades_seq (seq),
    CONSTRAINT exam_grades_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS paid_charges (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(120) NOT NULL,
    paid BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY paid_charges_seq (seq),
    CONSTRAINT paid_charges_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS charge_receipts (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(120) NOT NULL,
    payment_method VARCHAR(20) NOT NULL DEFAULT '',
    reference VARCHAR(60) NOT NULL DEFAULT '',
    payment_date_label VARCHAR(60) NOT NULL DEFAULT '',
    receipt_number VARCHAR(20) NOT NULL DEFAULT '',
    registered_by_name VARCHAR(120) NOT NULL DEFAULT '',
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY charge_receipts_seq (seq),
    CONSTRAINT charge_receipts_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS waived_charges (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(120) NOT NULL,
    reason VARCHAR(500) NOT NULL DEFAULT '',
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY waived_charges_seq (seq),
    CONSTRAINT waived_charges_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS payment_reversals (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(120) NOT NULL,
    reason VARCHAR(500) NOT NULL DEFAULT '',
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY payment_reversals_seq (seq),
    CONSTRAINT payment_reversals_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS receipt_counters (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(20) NOT NULL,
    next_number INT NOT NULL DEFAULT 0,
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY receipt_counters_seq (seq),
    CONSTRAINT receipt_counters_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS student_documents (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(60) NOT NULL,
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY student_documents_seq (seq),
    CONSTRAINT student_documents_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS student_document_files (
    centre_id VARCHAR(40) NOT NULL,
    owner_id VARCHAR(60) NOT NULL,
    position INT NOT NULL,
    document_id VARCHAR(40) NOT NULL DEFAULT '',
    name VARCHAR(255) NOT NULL DEFAULT '',
    size VARCHAR(20) NOT NULL DEFAULT '',
    PRIMARY KEY (centre_id, owner_id, position),
    CONSTRAINT student_document_files_owner FOREIGN KEY (centre_id, owner_id) REFERENCES student_documents (centre_id, id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS class_cancellations (
    seq BIGINT NOT NULL AUTO_INCREMENT,
    centre_id VARCHAR(40) NOT NULL,
    id VARCHAR(60) NOT NULL,
    cancelled BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (centre_id, id),
    UNIQUE KEY class_cancellations_seq (seq),
    CONSTRAINT class_cancellations_centre FOREIGN KEY (centre_id) REFERENCES centres (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS id_sequences (
    name VARCHAR(40) NOT NULL,
    value BIGINT NOT NULL,
    PRIMARY KEY (name)
);

CREATE TABLE IF NOT EXISTS idempotency_keys (
    scope VARCHAR(255) NOT NULL,
    idempotency_key VARCHAR(255) NOT NULL,
    status INT NOT NULL,
    location VARCHAR(2000) NOT NULL DEFAULT '',
    body MEDIUMBLOB NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (scope, idempotency_key)
);

INSERT IGNORE INTO id_sequences (name, value) VALUES
    ('courses', 0),
    ('classes', 0),
    ('students', 0),
    ('users', 0),
    ('user-invitations', 0),
    ('audit-events', 0),
    ('sign-ins', 0),
    ('expenses', 0),
    ('recurring-expenses', 0);

INSERT IGNORE INTO roles (id, name, description, built_in, colour_index) VALUES
    ('gestor', 'Gestor principal', 'Acesso total ao centro e à configuração', TRUE, 0),
    ('secretaria', 'Secretaria', 'Atendimento, inscrições e cobranças', TRUE, 1),
    ('professor', 'Professor', 'Só as turmas que lhe foram atribuídas', TRUE, 2),
    ('financeiro', 'Financeiro', 'Propinas, despesas e relatórios', TRUE, 3);

INSERT IGNORE INTO role_permissions (owner_id, position, module, level) VALUES
    ('gestor', 0, 'dash', 'full'), ('gestor', 1, 'stu', 'full'), ('gestor', 2, 'insc', 'full'),
    ('gestor', 3, 'cur', 'full'), ('gestor', 4, 'att', 'full'), ('gestor', 5, 'grd', 'full'),
    ('gestor', 6, 'pay', 'full'), ('gestor', 7, 'exp', 'full'), ('gestor', 8, 'rep', 'full'),
    ('gestor', 9, 'set', 'full'), ('gestor', 10, 'aud', 'full'),
    ('secretaria', 0, 'dash', 'read'), ('secretaria', 1, 'stu', 'full'), ('secretaria', 2, 'insc', 'full'),
    ('secretaria', 3, 'cur', 'read'), ('secretaria', 4, 'att', 'read'), ('secretaria', 5, 'grd', 'read'),
    ('secretaria', 6, 'pay', 'reg'), ('secretaria', 7, 'exp', 'reg'), ('secretaria', 8, 'rep', 'none'),
    ('secretaria', 9, 'set', 'none'), ('secretaria', 10, 'aud', 'none'),
    ('professor', 0, 'dash', 'asg'), ('professor', 1, 'stu', 'asg'), ('professor', 2, 'insc', 'none'),
    ('professor', 3, 'cur', 'asg'), ('professor', 4, 'att', 'asg'), ('professor', 5, 'grd', 'asg'),
    ('professor', 6, 'pay', 'none'), ('professor', 7, 'exp', 'none'), ('professor', 8, 'rep', 'none'),
    ('professor', 9, 'set', 'none'), ('professor', 10, 'aud', 'none'),
    ('financeiro', 0, 'dash', 'read'), ('financeiro', 1, 'stu', 'read'), ('financeiro', 2, 'insc', 'none'),
    ('financeiro', 3, 'cur', 'read'), ('financeiro', 4, 'att', 'none'), ('financeiro', 5, 'grd', 'none'),
    ('financeiro', 6, 'pay', 'full'), ('financeiro', 7, 'exp', 'full'), ('financeiro', 8, 'rep', 'full'),
    ('financeiro', 9, 'set', 'none'), ('financeiro', 10, 'aud', 'read');
