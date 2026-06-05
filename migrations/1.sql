CREATE TABLE user_profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  email TEXT,
  interests TEXT,
  skills TEXT,
  education_level TEXT,
  education_field TEXT,
  education_institution TEXT,
  goal_short_term TEXT,
  goal_long_term TEXT,
  preferred_career_paths TEXT,
  years_experience INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);