#!/usr/bin/env python3
"""Recompute the Content-Security-Policy hashes in index.html.

The page allows only its own inline <script> and <style>, identified by SHA-256
hash. Run this after any edit to the script or style, or the browser will block them:

    python3 update-csp.py
"""
import base64
import hashlib
import pathlib
import re
import sys

path = pathlib.Path(__file__).with_name("index.html")
html = path.read_text(encoding="utf-8")


def digest(tag):
    blocks = re.findall(rf"<{tag}>(.*?)</{tag}>", html, flags=re.S)
    if len(blocks) != 1:
        sys.exit(f"Expected exactly one <{tag}> block in index.html, found {len(blocks)}.")
    # Browsers hash the text after the HTML parser turns CRLF/CR into LF.
    text = blocks[0].replace("\r\n", "\n").replace("\r", "\n")
    return base64.b64encode(hashlib.sha256(text.encode("utf-8")).digest()).decode()


script_hash, style_hash = digest("script"), digest("style")
new, n1 = re.subn(r"script-src 'sha256-[^']*'", f"script-src 'sha256-{script_hash}'", html)
new, n2 = re.subn(r"style-src 'sha256-[^']*'", f"style-src 'sha256-{style_hash}'", new)
if n1 != 1 or n2 != 1:
    sys.exit("Couldn't find the script-src and style-src entries in the CSP meta tag.")
if new != html:
    path.write_text(new, encoding="utf-8")
print(f"script-src sha256-{script_hash}\nstyle-src  sha256-{style_hash}")
