"""Import the reviewed workbook, preserving all source cells, row numbers and links.

Run with openpyxl installed: python scripts/import-mt-evidence.py /path/to/NeuroTool_MT_Evidence.xlsx
No inference or medical decision logic is performed by this importer.
"""
import argparse
import hashlib
import json
from pathlib import Path
from urllib.parse import urlparse
from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
SHEETS = {
    "Edge cases": ("edge", 61),
    "Guidelines": ("guide", 57),
    "Guideline quotes": ("gquote", 43),
    "Trial selection": ("trial", 35),
    "Results": ("result", 22),
    "Trial quotes": ("tquote", 20),
    "Further evidence": ("extra", 19),
    "Notes": ("note", 29),
    "Ongoing MeVO trials": ("ongoing", 5),
}
def import_book(path):
    workbook = load_workbook(path, data_only=True)
    if list(workbook.sheetnames) != list(SHEETS):
        raise ValueError("Unexpected sheet order or content; review importer and rule mappings.")
    data = {"source": path.name, "reviewed": "2026-12-21", "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
            "sheets": []}
    for name, (prefix, count) in SHEETS.items():
        s = workbook[name]
        headers = [c.value for c in s[6][1:]]
        if any(not isinstance(h, str) or not h for h in headers):
            raise ValueError(f"Invalid header in {name}")
        rows = []
        for i, row in enumerate(s.iter_rows(min_row=7), 7):
            vals = [c.value for c in row[1:]]
            if all(v is None for v in vals):
                continue
            links = {}
            for j, c in enumerate(row[1:]):
                if c.hyperlink:
                    target = c.hyperlink.target
                    if urlparse(target).scheme != "https":
                        raise ValueError(f"Non-HTTPS source at {name}!{c.coordinate}")
                    links[headers[j]] = target
            rows.append({"id":f"{prefix}-{i}", "row":i, "values":dict(zip(headers, vals)), "links":links})
        if len(rows) != count:
            raise ValueError(f"{name} changed: expected {count}, got {len(rows)}. Review all clinical mappings.")
        data["sheets"].append({"id":prefix, "name":name, "description":s["B5"].value, "headers":headers, "rows":rows})
    return data

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", type=Path)
    args = parser.parse_args()
    data = import_book(args.workbook)
    path = ROOT / "data/mt/evidence.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    print(f"Imported {sum(len(s['rows']) for s in data['sheets'])} rows, {sum(len(r['links']) for s in data['sheets'] for r in s['rows'])} links.")
