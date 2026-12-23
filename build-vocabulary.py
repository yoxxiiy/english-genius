"""Build a browser-readable vocabulary index from the attributed source CSVs."""
import csv
import json
from collections import Counter
from pathlib import Path

base = Path(__file__).parent / "data"
sources = [
    ("cefrj-vocabulary-profile-1.5.csv", "cefrj"),
    ("octanove-vocabulary-profile-c1c2-1.0.csv", "octanove"),
]
entries = {}
for filename, source in sources:
    with (base / filename).open(encoding="utf-8-sig", newline="") as file:
        for row in csv.DictReader(file):
            term = row["headword"].strip()
            level = row["CEFR"].strip()
            if not term or level not in {"A1", "A2", "B1", "B2", "C1", "C2"}:
                continue
            # Preserve the source spelling. Group duplicate spellings only within
            # the same level and retain their distinct parts of speech.
            key = (term, level)
            item = entries.setdefault(key, {"word": term, "level": level, "pos": [], "sources": []})
            pos = row.get("pos", "").strip()
            if pos and pos not in item["pos"]:
                item["pos"].append(pos)
            if source not in item["sources"]:
                item["sources"].append(source)
levels = {level: [] for level in ("A1", "A2", "B1", "B2", "C1", "C2")}
for item in sorted(entries.values(), key=lambda entry: (entry["word"].casefold(), entry["word"])):
    levels[item["level"]].append(item)
result = {
    "schema_version": 1,
    "sources": {
        "cefrj": {
            "name": "The CEFR-J Wordlist Version 1.5",
            "creator": "Yukio Tono, Tokyo University of Foreign Studies",
            "terms": "Free for research and commercial use with proper citation. Copyright Tono Laboratory at TUFS.",
            "url": "https://github.com/openlanguageprofiles/olp-en-cefrj",
            "original": "http://www.cefr-j.org/download.html",
        },
        "octanove": {
            "name": "Octanove Vocabulary Profile C1/C2 Version 1.0",
            "creator": "Octanove Labs",
            "license": "CC BY-SA 4.0",
            "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
            "url": "https://github.com/openlanguageprofiles/olp-en-cefrj",
        },
    },
    "changes": "Converted CSV to JSON. Trimmed whitespace, grouped identical headword and level records, and collected their parts of speech. Entries with the same headword at different levels are retained separately.",
    "levels": levels,
}
output = base / "vocabulary.json"
output.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
(base / "vocabulary-data.js").write_text(
    "window.ENGLISH_VOCABULARY=" + json.dumps(result, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + ";\n",
    encoding="utf-8",
)
print("Entries by level", {key: len(value) for key, value in levels.items()})
print("Total level entries", len(entries))
print("Unique spellings across levels", len({item["word"] for item in entries.values()}))
print("Multiple levels", sum(1 for n in Counter(item["word"] for item in entries.values()).values() if n > 1))
print("Bytes", output.stat().st_size)
