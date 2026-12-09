
import os
import shutil
import tempfile
from pathlib import Path

from fastapi import APIRouter, UploadFile, File, HTTPException

from app.services.ocr_service import extract_invoice_data

router = APIRouter(
    prefix="/api/v1/invoices",
    tags=["Invoices"]
)

ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg"}


@router.post("/upload")
def upload_invoice(file: UploadFile = File(...)):

    temp_path = None

    try:
        # Validate file extension
        extension = Path(file.filename or "").suffix.lower()

        if extension not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail="Only PDF, PNG, JPG and JPEG files are allowed."
            )

        # Save uploaded file temporarily
        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=extension
        ) as temp_file:

            temp_path = temp_file.name
            shutil.copyfileobj(file.file, temp_file)

        # Call teammate's OCR function
        extracted_data = extract_invoice_data(temp_path)

        # Return extracted information
        return {
            "success": True,
            "message": "Invoice processed successfully",
            "data": extracted_data
        }

    except HTTPException:
        raise

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error))

    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error))

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Invoice processing failed."
        )

    finally:
        # Delete temporary file
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)
