import re
import cv2
import numpy as np
from PIL import Image
import easyocr
from typing import Dict, Any

class LabReportOCRParser:
    def __init__(self, gpu: bool = False):
        print("Initializing EasyOCR Engine for Clinical Lab Documents...")
        self.reader = easyocr.Reader(['en'], gpu=gpu)

    def preprocess_image(self, image_path: str) -> np.ndarray:
        """ইমেজের নয়েজ রিমুভ ও কনট্রাস্ট অপ্টিমাইজেশন"""
        img = cv2.imread(image_path)
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        # টেক্সটের ক্ল্যারিটি বাড়াতে অ্যাডাপটিভ থ্রেশহোল্ডিং
        processed = cv2.adaptiveThreshold(
            gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 11, 2
        )
        return gray

    def extract_biomarkers(self, text: str) -> Dict[str, Any]:
        """OCR টেক্সট থেকে প্যাটার্ন মিলিয়ে ক্লিনিক্যাল বায়োমার্কার বের করা"""
        data = {
            "serum_creatinine": None,
            "egfr": None,
            "bun": None,
            "ast_sgot": None,
            "alt_sgpt": None,
            "patient_age": None,
            "is_female": None,
            "raw_matches": []
        }

        # ১. Serum Creatinine (e.g., Creatinine: 1.4 mg/dL)
        cr_match = re.search(r'(?:serum\s+)?creatinine[^0-9]*([0-9]+\.?[0-9]*)', text, re.IGNORECASE)
        if cr_match:
            try:
                data["serum_creatinine"] = float(cr_match.group(1))
                data["raw_matches"].append(f"Creatinine: {data['serum_creatinine']} mg/dL")
            except ValueError:
                pass

        # ২. eGFR (e.g., eGFR: 54 mL/min)
        egfr_match = re.search(r'(?:egfr|gfr)[^0-9]*([0-9]+\.?[0-9]*)', text, re.IGNORECASE)
        if egfr_match:
            try:
                data["egfr"] = float(egfr_match.group(1))
                data["raw_matches"].append(f"eGFR: {data['egfr']} mL/min")
            except ValueError:
                pass

        # ৩. BUN (Blood Urea Nitrogen)
        bun_match = re.search(r'(?:bun|blood\s+urea\s+nitrogen|urea)[^0-9]*([0-9]+\.?[0-9]*)', text, re.IGNORECASE)
        if bun_match:
            try:
                data["bun"] = float(bun_match.group(1))
                data["raw_matches"].append(f"BUN: {data['bun']} mg/dL")
            except ValueError:
                pass

        # ৪. Liver Enzymes: AST / SGOT
        ast_match = re.search(r'(?:ast|sgot)[^0-9]*([0-9]+\.?[0-9]*)', text, re.IGNORECASE)
        if ast_match:
            try:
                data["ast_sgot"] = float(ast_match.group(1))
                data["raw_matches"].append(f"AST/SGOT: {data['ast_sgot']} U/L")
            except ValueError:
                pass

        # ৫. Liver Enzymes: ALT / SGPT
        alt_match = re.search(r'(?:alt|sgpt)[^0-9]*([0-9]+\.?[0-9]*)', text, re.IGNORECASE)
        if alt_match:
            try:
                data["alt_sgpt"] = float(alt_match.group(1))
                data["raw_matches"].append(f"ALT/SGPT: {data['alt_sgpt']} U/L")
            except ValueError:
                pass

        # ৬. Age & Gender
        age_match = re.search(r'(?:age|yrs?)[^0-9]*([0-9]{1,2})', text, re.IGNORECASE)
        if age_match:
            try:
                data["patient_age"] = int(age_match.group(1))
            except ValueError:
                pass

        if re.search(r'\b(female|woman|f)\b', text, re.IGNORECASE):
            data["is_female"] = True
        elif re.search(r'\b(male|man|m)\b', text, re.IGNORECASE):
            data["is_female"] = False

        return data

    def parse_document(self, image_path: str) -> Dict[str, Any]:
        """পুরো OCR প্রসেস এক্সিকিউট করা"""
        gray_img = self.preprocess_image(image_path)
        # EasyOCR টেক্সট লাইন রিড করা
        results = self.reader.readtext(gray_img, detail=0)
        full_text = " ".join(results)

        biomarkers = self.extract_biomarkers(full_text)
        return {
            "status": "SUCCESS",
            "extracted_biomarkers": biomarkers,
            "full_extracted_text": full_text
        }

if __name__ == "__main__":
    ocr = LabReportOCRParser()
    print("OCR Parser initialized successfully.")
