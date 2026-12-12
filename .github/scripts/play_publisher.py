"""Small Google Play Developer API helper for the shared Android release workflow.

    python3 play_publisher.py next-code --package io.github.shyakdas.moneytrack --out code.txt
        Writes the next free versionCode: one above the highest bundle or APK uploaded so far.

    python3 play_publisher.py promote --package com.picmorrow --from-track alpha --to-track production --out result.json
        Copies the newest release on the closed testing track to the production track and writes it
        as JSON ({"versionCode": ..., "name": ..., "already": false}).

Results go to --out (stdout when left out); errors are printed as GitHub Actions error annotations.

Reads the service account key from the PLAY_SERVICE_ACCOUNT_JSON environment variable. Needs
google-auth and requests (pip install google-auth requests).
"""

from __future__ import annotations

import argparse
import json
import os
import sys

from google.auth.transport.requests import AuthorizedSession
from google.oauth2 import service_account

API = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications"
SCOPE = "https://www.googleapis.com/auth/androidpublisher"


def fail(message: str) -> None:
    print(f"::error title=Google Play::{message}")
    sys.exit(1)


def open_session() -> AuthorizedSession:
    raw = os.environ.get("PLAY_SERVICE_ACCOUNT_JSON", "")
    if not raw.strip():
        fail("The PLAY_SERVICE_ACCOUNT_JSON secret is missing in this repo.")
    try:
        info = json.loads(raw)
    except json.JSONDecodeError:
        fail("PLAY_SERVICE_ACCOUNT_JSON is not valid JSON. Paste the whole key file as the secret.")
    creds = service_account.Credentials.from_service_account_info(info, scopes=[SCOPE])
    return AuthorizedSession(creds)


def call(session: AuthorizedSession, method: str, path: str, **kwargs) -> dict:
    response = session.request(method, f"{API}/{path}", timeout=60, **kwargs)
    if response.status_code >= 400:
        try:
            detail = response.json()["error"]["message"]
        except (ValueError, KeyError, TypeError):
            detail = response.text[:300]
        hint = ""
        if response.status_code in (401, 403):
            hint = (
                " Check that the service account is invited in Play Console > Users and permissions"
                " with access to this app and the release permission for this track."
            )
        fail(f"{method} {path} failed ({response.status_code}): {detail}.{hint}")
    return response.json() if response.content else {}


def version_codes(release: dict) -> list[int]:
    return [int(code) for code in release.get("versionCodes", [])]


def write(out: str | None, text: str) -> None:
    if out:
        with open(out, "w", encoding="utf-8") as handle:
            handle.write(text + "\n")
    else:
        print(text)


def next_code(session: AuthorizedSession, package: str, out: str | None) -> None:
    edit = call(session, "POST", f"{package}/edits")["id"]
    try:
        codes = [0]
        for kind in ("bundles", "apks"):
            for item in call(session, "GET", f"{package}/edits/{edit}/{kind}").get(kind, []):
                codes.append(int(item["versionCode"]))
        for track in call(session, "GET", f"{package}/edits/{edit}/tracks").get("tracks", []):
            for release in track.get("releases", []):
                codes.extend(version_codes(release))
    finally:
        call(session, "DELETE", f"{package}/edits/{edit}")
    write(out, str(max(codes) + 1))


def promote(session: AuthorizedSession, package: str, source: str, target: str, out: str | None) -> None:
    edit = call(session, "POST", f"{package}/edits")["id"]
    committed = False
    try:
        releases = call(session, "GET", f"{package}/edits/{edit}/tracks/{source}").get("releases", [])
        live = [r for r in releases if r.get("status") in ("completed", "inProgress") and version_codes(r)]
        if not live:
            fail(f"Nothing is live on the {source} track to promote. Deploy to closed testing first.")
        newest = max(live, key=lambda r: max(version_codes(r)))
        codes = version_codes(newest)

        current = call(session, "GET", f"{package}/edits/{edit}/tracks/{target}").get("releases", [])
        if any(r.get("status") == "completed" and set(version_codes(r)) == set(codes) for r in current):
            result = {"versionCode": max(codes), "name": newest.get("name", ""), "already": True}
            write(out, json.dumps(result))
            return

        release = {
            "name": newest.get("name") or str(max(codes)),
            "versionCodes": [str(code) for code in codes],
            "status": "completed",
        }
        if newest.get("releaseNotes"):
            release["releaseNotes"] = newest["releaseNotes"]
        call(session, "PUT", f"{package}/edits/{edit}/tracks/{target}", json={"track": target, "releases": [release]})
        call(session, "POST", f"{package}/edits/{edit}:commit")
        committed = True
        write(out, json.dumps({"versionCode": max(codes), "name": release["name"], "already": False}))
    finally:
        if not committed:
            session.request("DELETE", f"{API}/{package}/edits/{edit}", timeout=60)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)
    code = sub.add_parser("next-code")
    code.add_argument("--package", required=True)
    code.add_argument("--out")
    prom = sub.add_parser("promote")
    prom.add_argument("--package", required=True)
    prom.add_argument("--from-track", default="alpha")
    prom.add_argument("--to-track", default="production")
    prom.add_argument("--out")
    args = parser.parse_args()

    session = open_session()
    if args.command == "next-code":
        next_code(session, args.package, args.out)
    else:
        promote(session, args.package, args.from_track, args.to_track, args.out)


if __name__ == "__main__":
    main()
