#!/usr/bin/env python3
"""Write model-data.js, a Base64 copy of mgs5.glb, so index.html also works by double-click (file://)."""
import base64
from pathlib import Path
ROOT = Path(__file__).resolve().parent
with open(ROOT / 'model-data.js', 'wb') as f, open(ROOT / 'mgs5.glb', 'rb') as g:
    f.write(b'window.MGS5_MODEL_BASE64="')
    while block := g.read(3 * 1024 * 1024):
        f.write(base64.b64encode(block))
    f.write(b'";\n')
