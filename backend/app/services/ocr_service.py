import re
from pathlib import Path
from typing import Any

import pymupdf
import pytesseract
from dateutil import parser as date_parser
from PIL import Image, ImageOps


# ---------------------------------------------------------
# Tesseract configuration
# ---------------------------------------------------------

WINDOWS_TESSERACT = Path(
    r"C:\Program Files\Tesseract-OCR\tesseract.exe"
)

if WINDOWS_TESSERACT.exists():
    pytesseract.pytesseract.tesseract_cmd = str(WINDOWS_TESSERACT)

SUPPORTED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg"}


# ---------------------------------------------------------
# OCR
# ---------------------------------------------------------

def _prepare_image(image: Image.Image) -> Image.Image:
    image = ImageOps.grayscale(image)
    return ImageOps.autocontrast(image)


def _ocr_image(image: Image.Image) -> str:
    image = _prepare_image(image)
    results = []

    for psm in [6, 4, 11]:
        text = pytesseract.image_to_string(
            image,
            config=f"--oem 3 --psm {psm}",
        )
        results.append(text)

    return max(results, key=lambda value: len(value.strip()))


def _extract_text_from_pdf(file_path: Path) -> str:
    extracted_pages = []

    with pymupdf.open(file_path) as pdf:
        for page in pdf:
            text = page.get_text("text").strip()

            if len(text) < 40:
                pixmap = page.get_pixmap(
                    matrix=pymupdf.Matrix(2.5, 2.5),
                    alpha=False,
                )
                image = Image.frombytes(
                    "RGB",
                    [pixmap.width, pixmap.height],
                    pixmap.samples,
                )
                text = _ocr_image(image)

            extracted_pages.append(text)

    return "\n".join(extracted_pages)


def _extract_raw_text(file_path: Path) -> str:
    extension = file_path.suffix.lower()

    if extension == ".pdf":
        return _extract_text_from_pdf(file_path)

    if extension in {".png", ".jpg", ".jpeg"}:
        with Image.open(file_path) as image:
            return _ocr_image(image)

    raise ValueError(
        f"Unsupported file type: {extension}. "
        "Supported types: PDF, PNG, JPG, JPEG."
    )


# ---------------------------------------------------------
# Text parsing helpers
# ---------------------------------------------------------

def _clean_text(text: str) -> str:
    text = text.replace("\u00a0", " ").replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{2,}", "\n", text)
    return text.strip()


def _parse_amount(value: str | None) -> float | None:
    if not value:
        return None

    value = value.strip()
    negative = value.startswith("(") and value.endswith(")")

    value = re.sub(r"[₹$€£]", "", value)
    value = re.sub(
        r"\b(?:INR|USD|EUR|GBP|Rs\.?)\b",
        "",
        value,
        flags=re.I,
    )
    value = value.replace(",", "")
    value = value.replace("(", "").replace(")", "")
    value = re.sub(r"[^0-9.\-]", "", value)

    if not value or value in {"-", ".", "-."}:
        return None

    try:
        amount = float(value)
        return -abs(amount) if negative else amount
    except ValueError:
        return None


def _parse_date(value: str | None) -> str | None:
    if not value:
        return None

    value = value.strip(" :.-")

    try:
        parsed = date_parser.parse(value, dayfirst=True, fuzzy=True)
        return parsed.date().isoformat()
    except (ValueError, OverflowError, TypeError):
        return None


def _is_label_line(line: str, labels: list[str]) -> bool:
    cleaned = line.strip().rstrip(":").strip()

    return any(
        re.fullmatch(label, cleaned, flags=re.I)
        for label in labels
    )


def _find_labeled_value(
    text: str,
    labels: list[str],
    value_pattern: str,
    lookahead: int = 2,
) -> str | None:
    """
    Find a value either on the label line or on a nearby following line.
    Labels are regular expressions.
    """
    lines = [line.strip() for line in text.splitlines()]

    # Same-line values first.
    for line in lines:
        for label in labels:
            match = re.search(
                rf"(?:{label})\s*[:#\-]?\s*({value_pattern})",
                line,
                flags=re.I,
            )
            if match:
                value = match.group(1).strip()
                if value:
                    return value

    # Labels and values may be on separate lines.
    for index, line in enumerate(lines):
        if not _is_label_line(line, labels):
            continue

        for next_index in range(index + 1, min(index + lookahead + 1, len(lines))):
            candidate = lines[next_index].strip()

            if not candidate:
                continue

            # Ignore percentages (e.g. Tax 8.5% $54.44).
            if re.fullmatch(r"\d+(?:\.\d+)?\s*%", candidate):
                continue

            match = re.search(value_pattern, candidate, flags=re.I)
            if match:
                value = match.group(0).strip()
                if value:
                    return value

    return None


# ---------------------------------------------------------
# Invoice field extraction
# ---------------------------------------------------------

def _extract_invoice_number(text: str) -> str | None:
    return _find_labeled_value(
        text,
        [
            r"invoice\s*(?:number|no\.?|#)",
            r"inv\s*(?:number|no\.?|#)",
            r"bill\s*(?:number|no\.?|#)",
            r"invoice\s*#",
        ],
        r"[A-Z0-9][A-Z0-9\/\-]*",
        lookahead=1,
    )


def _extract_vendor_name(text: str) -> str | None:
    """
    Heuristic vendor detection from the invoice's top section.
    Skips common OCR logo fragments and invoice headings.
    """
    excluded_exact = {
        "your logo",
        "logo",
        "invoice",
        "tax invoice",
        "bill",
        "bill to",
        "ship to",
        "order details",
        "order",
        "northwind.example",
        "thank you for your order",
    }
    excluded_tokens = (
        "invoice", "bill to", "ship to", "date", "gstin", "tax id",
        "pan", "phone", "email", "www.", "http", "address",
        "order #", "tracking", "terms", "payment",
    )

    lines = [line.strip(" :|-\t") for line in text.splitlines()[:25]]

    for line in lines:
        normalized = re.sub(r"\s+", " ", line).strip()
        lower = normalized.lower()

        if len(normalized) < 5 or lower in excluded_exact:
            continue
        if any(token in lower for token in excluded_tokens):
            continue
        if not re.search(r"[A-Za-z]", normalized):
            continue
        if re.search(r"[\w.-]+@[\w.-]+", normalized):
            continue
        if re.search(r"https?://|www\.", normalized, flags=re.I):
            continue
        if sum(char.isdigit() for char in normalized) > len(normalized) * 0.35:
            continue

        # Skip short isolated OCR fragments such as "oon" or "bot".
        words = re.findall(r"[A-Za-z]+", normalized)
        if len(words) == 1 and len(words[0]) < 5:
            continue

        # "Your Logo" is a template placeholder, not a vendor.
        if "your logo" in lower:
            continue

        return normalized[:150]

    return None


_DATE_PATTERN = (
    r"\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}"
    r"|"
    r"\d{4}[\/\-.]\d{1,2}[\/\-.]\d{1,2}"
    r"|"
    r"\d{1,2}\s+[A-Za-z]{3,9}\s+\d{2,4}"
    r"|"
    r"[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{2,4}"
)


def _extract_date_by_labels(text: str, labels: list[str]) -> str | None:
    value = _find_labeled_value(
        text,
        labels,
        _DATE_PATTERN,
        lookahead=2,
    )
    return _parse_date(value) if value else None


def _extract_amount_by_labels(
    text: str,
    labels: list[str],
    lookahead: int = 3,
) -> float | None:
    amount_pattern = (
        r"(?:₹|Rs\.?|INR|USD|EUR|GBP|\$|€|£)?\s*"
        r"\(?-?\d[\d,]*(?:\.\d{1,2})?\)?"
    )

    value = _find_labeled_value(
        text,
        labels,
        amount_pattern,
        lookahead=lookahead,
    )
    return _parse_amount(value) if value else None


def _extract_currency(text: str) -> str | None:
    upper_text = text.upper()

    if "₹" in text or re.search(r"\bINR\b|\bRS\.?\b", upper_text):
        return "INR"
    if "$" in text or re.search(r"\bUSD\b", upper_text):
        return "USD"
    if "€" in text or re.search(r"\bEUR\b", upper_text):
        return "EUR"
    if "£" in text or re.search(r"\bGBP\b", upper_text):
        return "GBP"

    return None


# ---------------------------------------------------------
# Line-item extraction
# ---------------------------------------------------------

def _is_quantity(line: str) -> bool:
    value = _parse_amount(line)
    return value is not None and value >= 0 and re.fullmatch(
        r"\d+(?:\.\d+)?", line.strip()
    ) is not None


def _is_unit(line: str) -> bool:
    return bool(re.fullmatch(r"[A-Za-z]{1,8}", line.strip()))


def _is_sku(line: str) -> bool:
    line = line.strip()
    return bool(
        re.fullmatch(r"[A-Za-z]{2,8}[-_][A-Za-z0-9]{1,12}", line)
    )


def _extract_items(text: str) -> list[dict[str, Any]]:
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    items: list[dict[str, Any]] = []

    stop_pattern = re.compile(
        r"^(?:sub\s*total|subtotal|discount|shipping|shipping\s*&\s*handling|"
        r"tax(?:\s+\d+(?:\.\d+)?%)?|grand\s*total|total|amount\s+paid|"
        r"amount\s+due|balance\s+due|net\s+payable)\b",
        flags=re.I,
    )

    # Find the table header and move to the first data row.
    header_index = None
    for i, line in enumerate(lines):
        if line.lower().strip() == "description":
            window = " ".join(lines[i:i + 10]).lower()
            if ("qty" in window or "quantity" in window) and (
                "price" in window or "amount" in window or "total" in window
            ):
                header_index = i
                break

    if header_index is None:
        return items

    data_start = header_index + 1

    # In a vertical OCR extraction, the headings can span multiple lines.
    # Advance over likely header labels until the first SKU or item data.
    for j in range(header_index + 1, min(header_index + 12, len(lines))):
        if _is_sku(lines[j]):
            data_start = j
            break

        header_line = lines[j].lower().strip()
        if header_line in {
            "qty", "quantity", "unit", "unit price", "price",
            "amount", "total", "init", "it price", "am!", "it",
        }:
            data_start = j + 1
            continue

        if stop_pattern.match(lines[j]):
            return items

    table_lines = []
    for line in lines[data_start:]:
        if stop_pattern.match(line):
            break
        if line.lower() in {
            "returns accepted", "payment methods", "notes", "thank you for your order",
        }:
            break
        table_lines.append(line)

    # Layout B: SKU, description, quantity, unit, unit price, amount.
    i = 0
    while i < len(table_lines):
        if _is_sku(table_lines[i]) and i + 5 < len(table_lines):
            sku = table_lines[i]
            description = table_lines[i + 1]
            quantity_text = table_lines[i + 2]
            unit_text = table_lines[i + 3]
            price_text = table_lines[i + 4]
            total_text = table_lines[i + 5]

            unit_price = _parse_amount(price_text)
            line_total = _parse_amount(total_text)

            if (
                _is_quantity(quantity_text)
                and _is_unit(unit_text)
                and unit_price is not None
                and line_total is not None
            ):
                items.append({
                    "description": description,
                    "quantity": _parse_amount(quantity_text),
                    "unit_price": unit_price,
                    "total": line_total,
                })
                i += 6
                continue
        i += 1

    if items:
        return items

    # Layout A: description, quantity, unit price, line total.
    i = 0
    while i + 3 < len(table_lines):
        description = table_lines[i]
        quantity_text = table_lines[i + 1]
        price_text = table_lines[i + 2]
        total_text = table_lines[i + 3]

        price = _parse_amount(price_text)
        line_total = _parse_amount(total_text)

        if (
            description
            and not _is_sku(description)
            and _is_quantity(quantity_text)
            and price is not None
            and line_total is not None
        ):
            items.append({
                "description": description,
                "quantity": _parse_amount(quantity_text),
                "unit_price": price,
                "total": line_total,
            })
            i += 4
        else:
            i += 1

    return items


# ---------------------------------------------------------
# Public function
# ---------------------------------------------------------

def extract_invoice_data(file_path: str) -> dict[str, Any]:
    """
    Extract structured invoice data from PDF or image.
    Missing or unreadable fields are returned as None.
    """
    path = Path(file_path)

    if not path.exists():
        raise FileNotFoundError(f"Invoice file not found: {file_path}")

    if path.suffix.lower() not in SUPPORTED_EXTENSIONS:
        raise ValueError(
            "Unsupported file type. Please provide a PDF, PNG, JPG, or JPEG."
        )

    try:
        raw_text = _extract_raw_text(path)
    except pytesseract.TesseractNotFoundError as error:
        raise RuntimeError(
            "Tesseract OCR was not found. Install Tesseract and ensure "
            "it is available in PATH or configure its executable path."
        ) from error

    text = _clean_text(raw_text)

    if not text:
        raise RuntimeError("No text could be extracted from the invoice.")

    invoice_number = _extract_invoice_number(text)
    vendor_name = _extract_vendor_name(text)

    invoice_date = _extract_date_by_labels(
        text,
        [r"invoice\s*date", r"bill\s*date", r"dated"],
    )
    due_date = _extract_date_by_labels(
        text,
        [r"due\s*date", r"payment\s*due", r"payable\s*by"],
    )

    subtotal = _extract_amount_by_labels(
        text,
        [r"sub\s*total", r"subtotal", r"taxable\s*value"],
    )
    tax_amount = _extract_amount_by_labels(
        text,
        [r"total\s*tax", r"tax\s*amount", r"gst\s*amount", r"^tax$"],
    )
    total_amount = _extract_amount_by_labels(
        text,
        [
            r"grand\s*total",
            r"invoice\s*total",
            r"total\s*amount",
            r"amount\s*due",
            r"balance\s*due",
            r"net\s*payable",
            r"^total$",
        ],
    )

    currency = _extract_currency(text)
    items = _extract_items(text)

    return {
        "invoice_number": invoice_number,
        "vendor_name": vendor_name,
        "invoice_date": invoice_date,
        "due_date": due_date,
        "subtotal": subtotal,
        "tax_amount": tax_amount,
        "total_amount": total_amount,
        "currency": currency,
        "items": items,
    }
