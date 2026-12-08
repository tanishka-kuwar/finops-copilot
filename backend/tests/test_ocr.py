
import sys
import json
from pathlib import Path

# Add backend folder to Python path
BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from app.services.ocr_service import (
    extract_invoice_data,
    _extract_raw_text,
    _clean_text,
)


def main():
    print("===================================")
    print("       FINOPS COPILOT OCR TEST")
    print("===================================")

    # Check whether invoice path was provided
    if len(sys.argv) < 2:
        print("\nERROR: No invoice file provided.")
        print("\nUsage:")
        print(
            "python backend/tests/test_ocr.py "
            "backend/samples/sample_invoice_ocr.png"
        )
        return

    invoice_path = sys.argv[1]

    print(f"\nInvoice file: {invoice_path}")

    # Check file existence
    if not Path(invoice_path).exists():
        print("\nERROR: Invoice file does not exist.")
        return

    print("\nStarting OCR extraction...")
    print("Please wait...\n")

    try:
        print("RAW OCR TEXT:")
        print("-----------------------------------")

        raw_text = _extract_raw_text(Path(invoice_path))
        print(_clean_text(raw_text))

        print("-----------------------------------")
        result = extract_invoice_data(invoice_path)

        print("OCR EXTRACTION COMPLETED")
        print("-----------------------------------")
        print(json.dumps(result, indent=4, ensure_ascii=False))

        # Save output to a JSON file
        output_path = Path("backend") / "samples" / "ocr_result.json"

        output_path.parent.mkdir(parents=True, exist_ok=True)

        with open(output_path, "w", encoding="utf-8") as file:
            json.dump(
                result,
                file,
                indent=4,
                ensure_ascii=False,
            )

        print("\n-----------------------------------")
        print(f"Result saved to: {output_path}")

    except Exception as error:
        print("\nOCR EXTRACTION FAILED")
        print("-----------------------------------")
        print(f"Error: {error}")


if __name__ == "__main__":
    main()
