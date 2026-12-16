import os
from pathlib import Path

os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"

ROOT_DIR = Path(__file__).resolve().parents[3]
DB_DIR = ROOT_DIR / "database"

# .env ফাইল থাকলে সেখান থেকে এনভায়রনমেন্ট ভেরিয়েবল লোড করা
env_path = ROOT_DIR / ".env"
if env_path.exists():
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip())

SAFETY_DB_PATH = DB_DIR / "clinical_safety.db"
EHR_DB_PATH = DB_DIR / "patient_ehr.db"
VECTOR_STORE_PATH = DB_DIR / "kdigo_vector_store.json"

OLLAMA_API_URL = os.getenv("OLLAMA_API_URL", "http://127.0.0.1:11434/api/generate")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:7b")
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
