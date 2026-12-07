-- R Shree Ganesh Placement Services — Production Database Schema (PostgreSQL / MySQL Compatible)
-- Owner: Sunil Khilnani
-- Note: Candidate personal data is stored directly in readable columns (unencrypted) as requested.

CREATE TABLE owner_accounts (
  id VARCHAR(64) PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  gmail VARCHAR(190) UNIQUE NOT NULL,
  password_plain VARCHAR(190) NOT NULL,
  security_pin VARCHAR(32) NOT NULL,
  last_login_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE candidate_accounts (
  id VARCHAR(64) PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  gmail VARCHAR(190) UNIQUE NOT NULL,
  phone VARCHAR(40) NOT NULL,
  password_plain VARCHAR(190) NOT NULL,
  status VARCHAR(32) DEFAULT 'Active',
  last_login_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE candidates_personal_db (
  id VARCHAR(64) PRIMARY KEY,
  account_id VARCHAR(64) REFERENCES candidate_accounts(id),
  full_name VARCHAR(150) NOT NULL,
  gmail VARCHAR(190) UNIQUE NOT NULL,
  phone VARCHAR(40) NOT NULL,
  whatsapp_number VARCHAR(40) NOT NULL,
  date_of_birth DATE NULL,
  full_address TEXT NOT NULL,
  city VARCHAR(100) NOT NULL,
  education VARCHAR(200) NOT NULL,
  experience_years NUMERIC(4,1) NOT NULL,
  current_role VARCHAR(150) NOT NULL,
  desired_job_role VARCHAR(150) NOT NULL,
  category VARCHAR(40) NOT NULL CHECK (
    category IN ('Manager', 'Supervisor', 'Telecaller', 'Helpers', 'Receptionist', 'Accountant')
  ),
  secondary_category VARCHAR(40) NULL,
  skills TEXT NOT NULL,
  expected_salary_lpa NUMERIC(6,2) NOT NULL,
  notice_period VARCHAR(32) NOT NULL,
  work_mode_preference VARCHAR(32) NOT NULL,
  pipeline_status VARCHAR(40) DEFAULT 'New Survey',
  career_goal_note TEXT,
  resume_file_name VARCHAR(255),
  resume_file_size_kb INTEGER,
  resume_summary_text TEXT,
  survey_completed_at DATE NOT NULL
);

CREATE TABLE resumes_db (
  id VARCHAR(64) PRIMARY KEY,
  candidate_id VARCHAR(64) REFERENCES candidates_personal_db(id),
  candidate_name VARCHAR(150) NOT NULL,
  candidate_gmail VARCHAR(190) NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_size_kb INTEGER NOT NULL,
  desired_job_input VARCHAR(180) NOT NULL,
  extracted_text TEXT NOT NULL,
  predicted_category VARCHAR(100) NOT NULL,
  confidence_percent INTEGER NOT NULL,
  extracted_skills TEXT NOT NULL,
  matched_vacancy_ids TEXT,
  uploaded_at DATE NOT NULL
);

CREATE TABLE clients_db (
  id VARCHAR(64) PRIMARY KEY,
  company_name VARCHAR(180) NOT NULL,
  contact_person VARCHAR(150) NOT NULL,
  gmail VARCHAR(190) UNIQUE NOT NULL,
  phone VARCHAR(40) NOT NULL,
  whatsapp_number VARCHAR(40) NOT NULL,
  industry VARCHAR(100) NOT NULL,
  city VARCHAR(100) NOT NULL,
  status VARCHAR(32) DEFAULT 'Active',
  notes TEXT,
  added_at DATE NOT NULL
);

CREATE TABLE vacancies_db (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  company_name VARCHAR(180) NOT NULL,
  client_gmail VARCHAR(190) NOT NULL,
  category VARCHAR(100) NOT NULL,
  location VARCHAR(120) NOT NULL,
  work_mode VARCHAR(32) NOT NULL,
  employment_type VARCHAR(40) NOT NULL,
  experience_min INTEGER NOT NULL,
  experience_max INTEGER NOT NULL,
  salary_range_lpa VARCHAR(80) NOT NULL,
  openings_count INTEGER NOT NULL,
  skills_required TEXT NOT NULL,
  description TEXT NOT NULL,
  posted_by VARCHAR(20) NOT NULL,
  status VARCHAR(40) NOT NULL,
  urgency VARCHAR(20) NOT NULL,
  banner_json TEXT NULL,
  created_at DATE NOT NULL
);

CREATE TABLE appointments_db (
  id VARCHAR(64) PRIMARY KEY,
  participant_id VARCHAR(64) REFERENCES candidates_personal_db(id),
  vacancy_id VARCHAR(64) REFERENCES vacancies_db(id),
  requested_by VARCHAR(32) NOT NULL,
  preferred_date DATE NOT NULL,
  preferred_time VARCHAR(32) NOT NULL,
  mode VARCHAR(64) NOT NULL,
  purpose TEXT NOT NULL,
  status VARCHAR(32) NOT NULL,
  owner_note TEXT,
  created_at DATE NOT NULL
);

CREATE TABLE chat_messages_db (
  id VARCHAR(64) PRIMARY KEY,
  thread_id VARCHAR(64) NOT NULL,
  sender_role VARCHAR(32) NOT NULL,
  sender_name VARCHAR(150) NOT NULL,
  sender_gmail VARCHAR(190) NOT NULL,
  message_text TEXT NOT NULL,
  read_by_owner BOOLEAN DEFAULT FALSE,
  read_by_peer BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- MASTER INDEXES + 6 ROLE CATEGORY FOLDER VIEWS
-- ============================================================================
CREATE INDEX idx_candidates_category ON candidates_personal_db(category);
CREATE INDEX idx_resumes_category ON resumes_db(predicted_category);
CREATE INDEX idx_vacancies_category ON vacancies_db(category);
CREATE INDEX idx_clients_category ON clients_db(industry);

CREATE VIEW view_managers_db AS
  SELECT * FROM candidates_personal_db WHERE category = 'Manager';

CREATE VIEW view_supervisors_db AS
  SELECT * FROM candidates_personal_db WHERE category = 'Supervisor';

CREATE VIEW view_telecallers_db AS
  SELECT * FROM candidates_personal_db WHERE category = 'Telecaller';

CREATE VIEW view_helpers_db AS
  SELECT * FROM candidates_personal_db WHERE category = 'Helpers';

CREATE VIEW view_receptionists_db AS
  SELECT * FROM candidates_personal_db WHERE category = 'Receptionist';

CREATE VIEW view_accountants_db AS
  SELECT * FROM candidates_personal_db WHERE category = 'Accountant';
