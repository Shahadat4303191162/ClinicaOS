import sqlite3
from app.core.config import SAFETY_DB_PATH, EHR_DB_PATH, DB_DIR

def get_safety_db():
    DB_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(SAFETY_DB_PATH), timeout=15.0)
    conn.row_factory = sqlite3.Row
    return conn

def get_ehr_db():
    DB_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(EHR_DB_PATH), timeout=15.0)
    conn.row_factory = sqlite3.Row
    return conn

def init_databases():
    conn = get_ehr_db()
    cursor = conn.cursor()

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS patients (
            patient_id TEXT PRIMARY KEY,
            phone TEXT UNIQUE,
            name TEXT NOT NULL,
            age INTEGER,
            gender TEXT,
            allergies TEXT DEFAULT 'None',
            chronic_conditions TEXT DEFAULT 'None',
            latest_creatinine REAL DEFAULT 1.0
        )
    ''')

    # পুরনো টেবিলে কলাম মিসিং থাকলে অটোমেটিক যোগ করা
    cursor.execute("PRAGMA table_info(patients)")
    existing_cols = {row["name"] for row in cursor.fetchall()}
    for col_name, col_def in [
        ("phone", "TEXT"),
        ("age", "INTEGER DEFAULT 30"),
        ("gender", "TEXT DEFAULT 'Male'"),
        ("allergies", "TEXT DEFAULT 'None'"),
        ("chronic_conditions", "TEXT DEFAULT 'None'"),
        ("latest_creatinine", "REAL DEFAULT 1.0")
    ]:
        if col_name not in existing_cols:
            try:
                cursor.execute(f"ALTER TABLE patients ADD COLUMN {col_name} {col_def}")
            except Exception:
                pass

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS visits (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_id TEXT,
            visit_date TEXT DEFAULT CURRENT_TIMESTAMP,
            diagnosis TEXT,
            prescribed_drugs TEXT,
            doctor_notes TEXT,
            egfr REAL,
            override_reason TEXT
        )
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS appointment_queue (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_id TEXT,
            patient_name TEXT,
            age INTEGER,
            gender TEXT,
            creatinine REAL,
            status TEXT DEFAULT 'WAITING',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    conn.commit()
    conn.close()
