
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.invoice import router as invoice_router

app = FastAPI(
    title="FinOps Copilot API",
    description="Invoice processing and financial automation API",
    version="1.0.0"
)

# Allow React frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register invoice routes
app.include_router(invoice_router)


@app.get("/")
def home():
    return {"message": "FinOps Copilot API is running"}
