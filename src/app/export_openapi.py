"""Write the committed OpenAPI document (FR-13): python -m app.export_openapi"""

import json

from app.config import ROOT, Settings
from app.main import create_app

if __name__ == "__main__":
    document = create_app(Settings(_env_file=None, database_url="sqlite://")).openapi()
    path = ROOT / "src" / "openapi.json"
    path.write_text(json.dumps(document, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(path)
