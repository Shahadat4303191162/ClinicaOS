from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.db.database import init_databases
from app.api.routes import reception, consultation, prescription

# সার্ভার চালু হওয়ার সাথে সাথে সব ডেটাবেজ টেবিল নিশ্চিত করা
init_databases()

app = FastAPI(title="ClinicaOS Production CDS API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(reception.router)
app.include_router(consultation.router)
app.include_router(prescription.router)

@app.get("/health")
def health_check():
    return {"status": "healthy", "database": "initialized"}
