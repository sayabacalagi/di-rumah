#!/usr/bin/env python3
"""
Migrasi non-destruktif Google Sheets (CSV export) -> Supabase PostgreSQL.
- Mode default adalah --dry-run (hanya audit & validasi, tidak menulis ke DB).
- Tidak pernah membaca/menyimpan plaintext password; hash lama masuk ke
  public.legacy_account_migrations untuk lazy password upgrade di Stage C.
"""
import argparse
import csv
import json
import os
import re
import secrets
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path


def norm_handle(raw):
    h = re.sub(r"\s+", "", str(raw or "").strip().lower())
    if not h:
        return ""
    if not h.startswith("@"):
        h = "@" + h
    h = "@" + re.sub(r"[^a-z0-9_.-]", "", h[1:])
    return h[:33] if len(h) >= 3 else ""


def load_csv(path):
    if not path.exists():
        return []
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def parse_bool(val):
    return str(val or "").strip().lower() in ("true", "1", "yes", "ya")


def safe_int(val):
    try:
        return int(round(float(val)))
    except (TypeError, ValueError):
        return None


def synthetic_email(handle):
    clean = re.sub(r"[^a-z0-9_.-]", "", handle.lstrip("@").lower())
    return f"{clean}@users.di-rumah.internal"


class SupabaseAdmin:
    def __init__(self, url, service_key):
        self.base = url.rstrip("/")
        self.headers = {
            "apikey": service_key,
            "Authorization": f"Bearer {service_key}",
            "Content-Type": "application/json",
        }

    def request(self, method, path, body=None, extra_headers=None):
        hdrs = dict(self.headers)
        if extra_headers:
            hdrs.update(extra_headers)
        data = json.dumps(body).encode("utf-8") if body is not None else None
        req = urllib.request.Request(self.base + path, data=data, headers=hdrs, method=method)
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                raw = resp.read().decode("utf-8", errors="ignore")
                return resp.status, (json.loads(raw) if raw.strip() else None)
        except urllib.error.HTTPError as e:
            err_txt = e.read().decode("utf-8", errors="ignore")
            raise RuntimeError(f"HTTP {e.code} {method} {path}: {err_txt[:300]}")

    def ensure_auth_user(self, handle):
        email = synthetic_email(handle)
        # Cek apakah profil dengan handle ini sudah ada
        _, rows = self.request(
            "GET",
            "/rest/v1/profiles?select=id,handle&handle=eq." + urllib.parse.quote(handle, safe=""),
        )
        if rows:
            return rows[0]["id"], False

        # Buat user baru di Supabase Auth dengan password acak kuat (pengguna lama login lewat lazy upgrade)
        payload = {
            "email": email,
            "password": secrets.token_urlsafe(32),
            "email_confirm": True,
            "user_metadata": {"handle": handle, "migrated_from_gsheet": True},
        }
        _, created = self.request("POST", "/auth/v1/admin/users", payload)
        uid = created.get("id") or (created.get("user") or {}).get("id")
        if not uid:
            raise RuntimeError(f"Gagal membaca UUID untuk {handle}")
        return uid, True

    def upsert(self, table, rows, on_conflict=None):
        if not rows:
            return
        qs = f"?on_conflict={on_conflict}" if on_conflict else ""
        self.request(
            "POST",
            f"/rest/v1/{table}{qs}",
            rows,
            extra_headers={"Prefer": "resolution=merge-duplicates,return=minimal"},
        )


def main():
    ap = argparse.ArgumentParser(description="Migrasi CSV Google Sheets di-rumah ke Supabase.")
    ap.add_argument("--input-dir", default="tmp_migration", help="Folder berisi Accounts.csv, Progress.csv, Requests.csv, Cheers.csv")
    ap.add_argument("--apply", action="store_true", help="Eksekusi tulis ke Supabase (default: dry-run saja)")
    args = ap.parse_args()

    in_dir = Path(args.input_dir)
    accounts = load_csv(in_dir / "Accounts.csv")
    progress = load_csv(in_dir / "Progress.csv")
    requests = load_csv(in_dir / "Requests.csv")
    cheers = load_csv(in_dir / "Cheers.csv")

    print(f"=== AUDIT DATA EKSPOR ({in_dir}) ===")
    print(f"  Accounts.csv : {len(accounts)} baris")
    print(f"  Progress.csv : {len(progress)} baris")
    print(f"  Requests.csv : {len(requests)} baris")
    print(f"  Cheers.csv   : {len(cheers)} baris")

    # 1. Validasi & deduplikasi Accounts
    seen_handles = {}
    dup_accounts = []
    invalid_accounts = 0
    for row in accounts:
        h = norm_handle(row.get("handle"))
        salt = str(row.get("salt") or "").strip()
        pw_hash = str(row.get("pw_hash") or "").strip()
        if not h or not pw_hash:
            invalid_accounts += 1
            continue
        if h in seen_handles:
            dup_accounts.append(h)
        seen_handles[h] = {
            "handle": h,
            "salt": salt,
            "pw_hash": pw_hash,
            "algo": str(row.get("algo") or row.get("hash_algo") or "sha256").strip() or "sha256",
            "created_at": str(row.get("created_at") or "").strip() or None,
        }

    # 2. Validasi Progress JSON
    parsed_progress = []
    bad_json = 0
    for row in progress:
        h = norm_handle(row.get("handle"))
        if not h:
            continue
        try:
            obj = json.loads(row.get("progress_json") or "{}")
            lessons = obj.get("lessons", {}) if isinstance(obj, dict) else {}
        except json.JSONDecodeError:
            bad_json += 1
            continue
        for slug, rec in lessons.items():
            if not isinstance(rec, dict):
                continue
            pre = rec.get("pretest") or {}
            post = rec.get("posttest") or {}
            parsed_progress.append({
                "handle": h,
                "module_slug": str(slug).strip(),
                "pretest_score": safe_int(pre.get("score")) if pre.get("submitted") else None,
                "pretest_correct": safe_int(pre.get("correct")) if pre.get("submitted") else None,
                "pretest_total": safe_int(pre.get("total")) if pre.get("submitted") else None,
                "pretest_timed_out": bool(pre.get("timedOut", False)),
                "pretest_submitted_at": pre.get("submittedAt") or None,
                "posttest_score": safe_int(post.get("score")) if post.get("submitted") else None,
                "posttest_correct": safe_int(post.get("correct")) if post.get("submitted") else None,
                "posttest_total": safe_int(post.get("total")) if post.get("submitted") else None,
                "posttest_timed_out": bool(post.get("timedOut", False)),
                "posttest_submitted_at": post.get("submittedAt") or None,
                "completed": bool(rec.get("completed") or post.get("submitted")),
                "raw_record": rec,
            })

    print("\n=== HASIL VALIDASI INTEGRITAS ===")
    print(f"  Akun valid unik         : {len(seen_handles)}")
    print(f"  Akun duplikat           : {len(dup_accounts)} {dup_accounts[:5]}")
    print(f"  Akun tidak valid/kosong : {invalid_accounts}")
    print(f"  Record progres valid    : {len(parsed_progress)}")
    print(f"  Progress JSON rusak     : {bad_json}")

    if not args.apply:
        print("\n[DRY-RUN SELESAI] Tidak ada data yang ditulis ke Supabase.")
        print("Untuk mengeksekusi migrasi nyata, set env SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY lalu jalankan dengan --apply.")
        return

    sb_url = os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
    sb_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    if not sb_url or not sb_key:
        print("ERROR: SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diset di environment.", file=sys.stderr)
        sys.exit(1)

    sb = SupabaseAdmin(sb_url, sb_key)
    handle_to_uid = {}

    print("\n=== MEMIGRASI AKUN & PROFIL ===")
    for h, acc in seen_handles.items():
        uid, is_new = sb.ensure_auth_user(h)
        handle_to_uid[h] = uid
        display = h.lstrip("@")
        sb.upsert("profiles", [{"id": uid, "handle": h, "display_name": display}], on_conflict="id")
        sb.upsert("user_identities", [{"user_id": uid, "mode": "pseudonymous", "display_name": display}], on_conflict="user_id,mode")
        sb.upsert("user_settings", [{"user_id": uid}], on_conflict="user_id")
        sb.upsert("legacy_account_migrations", [{
            "handle": h,
            "user_id": uid,
            "legacy_salt": acc["salt"],
            "legacy_pw_hash": acc["pw_hash"],
            "legacy_algo": acc["algo"],
        }], on_conflict="handle")
        print(f"  [{'NEW' if is_new else 'UPD'}] {h} -> {uid}")

    print("\n=== MEMIGRASI PROGRES BELAJAR ===")
    prog_batch = []
    skipped_orphan = 0
    for item in parsed_progress:
        uid = handle_to_uid.get(item["handle"])
        if not uid:
            skipped_orphan += 1
            continue
        row = dict(item)
        row.pop("handle", None)
        row["user_id"] = uid
        prog_batch.append(row)
    sb.upsert("learning_progress", prog_batch, on_conflict="user_id,module_slug")
    print(f"  Tersimpan: {len(prog_batch)} | Orphan handle dilewati: {skipped_orphan}")

    print("\n=== MEMIGRASI REQUESTS & CHEERS ===")
    req_batch = []
    for r in requests:
        topic = str(r.get("topic") or "").strip()[:200]
        if len(topic) < 2:
            continue
        req_handle = norm_handle(r.get("requester"))
        req_batch.append({
            "user_id": handle_to_uid.get(req_handle),
            "requester_label": str(r.get("requester") or "@pengunjung").strip()[:60],
            "module_name": str(r.get("module") or "Umum").strip()[:80],
            "topic": topic,
            "note": str(r.get("note") or "").strip()[:1000],
        })
    if req_batch:
        sb.upsert("material_requests", req_batch)

    cheer_batch = []
    for c in cheers:
        msg = str(c.get("message") or "").strip()[:240]
        if len(msg) < 3:
            continue
        raw_h = norm_handle(c.get("raw_handle"))
        is_anon = parse_bool(c.get("is_anonymous"))
        cheer_batch.append({
            "user_id": handle_to_uid.get(raw_h),
            "display_author": "Anonim" if is_anon else (str(c.get("display_author") or raw_h or "Anonim").strip()[:60]),
            "is_anonymous": is_anon,
            "message": msg,
        })
    if cheer_batch:
        sb.upsert("cheers", cheer_batch)

    print(f"  Requests: {len(req_batch)} | Cheers: {len(cheer_batch)}")
    print("\n[MIGRASI SELESAI] Verifikasi jumlah baris di Supabase Table Editor sebelum mematikan Apps Script.")


if __name__ == "__main__":
    main()
