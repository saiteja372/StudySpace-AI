
from io import BytesIO, StringIO
from pathlib import Path

from pypdf import PdfReader
from docx import Document
from pptx import Presentation
from openpyxl import load_workbook
import xlrd
from striprtf.striprtf import rtf_to_text
import csv


SUPPORTED_EXTENSIONS = {
    ".pdf", ".docx", ".doc", ".txt", ".rtf",
    ".pptx", ".ppt", ".xlsx", ".xls", ".csv",
    ".jpg", ".jpeg", ".png", ".webp"
}


def extract_text_from_file(filename: str, file_bytes: bytes) -> str:
    extension = Path(filename).suffix.lower()

    if extension not in SUPPORTED_EXTENSIONS:
        raise ValueError("This file format is not supported.")

    # PDF
    if extension == ".pdf":
        reader = PdfReader(BytesIO(file_bytes))
        text = "\n".join(
            page.extract_text() or "" for page in reader.pages
        )

    # Plain text
    elif extension == ".txt":
        text = file_bytes.decode("utf-8", errors="replace")

    # Word DOCX
    elif extension == ".docx":
        document = Document(BytesIO(file_bytes))
        text = "\n".join(
            paragraph.text for paragraph in document.paragraphs
        )

    # Rich Text Format
    elif extension == ".rtf":
        text = rtf_to_text(
            file_bytes.decode("utf-8", errors="replace")
        )

    # PowerPoint PPTX
    elif extension == ".pptx":
        presentation = Presentation(BytesIO(file_bytes))
        slides = []

        for slide_number, slide in enumerate(presentation.slides, 1):
            slide_text = [
                shape.text
                for shape in slide.shapes
                if shape.has_text_frame
            ]
            slides.append(
                f"Slide {slide_number}\n" + "\n".join(slide_text)
            )

        text = "\n\n".join(slides)

    # Excel XLSX
    elif extension == ".xlsx":
        workbook = load_workbook(
            BytesIO(file_bytes),
            data_only=True,
            read_only=True
        )
        rows = []

        for sheet in workbook.worksheets:
            rows.append(f"Sheet: {sheet.title}")

            for row in sheet.iter_rows(values_only=True):
                values = [str(value) for value in row if value is not None]
                if values:
                    rows.append(" | ".join(values))

        text = "\n".join(rows)
        workbook.close()

    # Excel XLS
    elif extension == ".xls":
        workbook = xlrd.open_workbook(file_contents=file_bytes)
        rows = []

        for sheet in workbook.sheets():
            rows.append(f"Sheet: {sheet.name}")

            for row_index in range(sheet.nrows):
                values = [
                    str(value)
                    for value in sheet.row_values(row_index)
                    if value != ""
                ]
                if values:
                    rows.append(" | ".join(values))

        text = "\n".join(rows)

    # CSV
    elif extension == ".csv":
        decoded = file_bytes.decode("utf-8-sig", errors="replace")
        reader = csv.reader(StringIO(decoded))
        text = "\n".join(" | ".join(row) for row in reader)

    else:
        raise ValueError(
            "This format requires conversion or image processing."
        )

    if not text.strip():
        raise ValueError(
            "No readable text was found. The file may be scanned or empty."
        )

    return text
