#!/usr/bin/env python3
"""
Get a Supabase JWT (reuse/refresh session or password sign-in),
then stream a chat completion using that JWT as KIRACLOUD_API_KEY.

Requires: requests
  pip install requests
"""

import os, json, time, stat, pathlib, argparse, requests, sys
from typing import Optional, Dict, Any

# ---------- tiny .env loader ----------
def load_dotenv(path: str = ".env") -> dict:
    env = {}
    p = pathlib.Path(path)
    if not p.exists():
        return env
    for line in p.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if "=" in line:
            k, v = line.split("=", 1)
            k, v = k.strip(), v.strip().strip('"').strip("'")
            env[k] = v
    return env

# ---------- helpers ----------
def save_session(sess_path: pathlib.Path, sess: Dict[str, Any]) -> None:
    sess_path.write_text(json.dumps(sess, indent=2))
    try:
        os.chmod(sess_path, stat.S_IRUSR | stat.S_IWUSR)  # 0600 on *nix
    except Exception:
        pass

def load_session(sess_path: pathlib.Path) -> Optional[Dict[str, Any]]:
    if not sess_path.exists():
        return None
    try:
        return json.loads(sess_path.read_text())
    except Exception:
        return None

def is_valid(sess: Optional[Dict[str, Any]], skew_sec: int = 60) -> bool:
    if not sess or "expires_at" not in sess or "access_token" not in sess:
        return False
    return sess["expires_at"] > int(time.time()) + skew_sec

# ---------- Supabase REST auth (no SDK) ----------
def sb_refresh(auth_base: str, anon_key: str, refresh_token: str) -> dict:
    headers = {"apikey": anon_key, "Content-Type": "application/json"}
    r = requests.post(
        f"{auth_base}/token?grant_type=refresh_token",
        headers=headers,
        json={"refresh_token": refresh_token},
        timeout=30,
    )
    if r.status_code != 200:
        raise RuntimeError(f"refresh failed: {r.status_code} {r.text}")
    data = r.json()
    data["expires_at"] = int(time.time()) + int(data.get("expires_in", 3600))
    return data

def sb_sign_in_password(auth_base: str, anon_key: str, email: str, password: str) -> dict:
    headers = {"apikey": anon_key, "Content-Type": "application/json"}
    r = requests.post(
        f"{auth_base}/token?grant_type=password",
        headers=headers,
        json={"email": email, "password": password},
        timeout=30,
    )
    if r.status_code != 200:
        raise RuntimeError(f"password sign-in failed: {r.status_code} {r.text}")
    data = r.json()
    data["expires_at"] = int(time.time()) + int(data.get("expires_in", 3600))
    return data

# ---------- Streaming request ----------
def stream_chat(api_url: str, jwt: str, model: str, prompt: str, insecure_tls: bool):
    headers = {"Authorization": f"Bearer {jwt}", "Content-Type": "application/json"}
    payload = {
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
        "stream": True,
    }
    with requests.post(api_url, headers=headers, json=payload, stream=True, timeout=300, verify=not insecure_tls) as resp:
        resp.raise_for_status()
        for line in resp.iter_lines(decode_unicode=True):
            if not line:
                continue
            if line.startswith("data: "):
                data = line[6:]
                if data == "[DONE]":
                    break
                try:
                    chunk = json.loads(data)
                    delta = chunk["choices"][0]["delta"].get("content")
                    if delta:
                        print(delta, end="", flush=True)
                except json.JSONDecodeError:
                    pass
    print()  # newline after stream

# ---------- main ----------
def main():
    parser = argparse.ArgumentParser(description="Get Supabase JWT and stream a chat call.")
    # normal parameters (no files)
    parser.add_argument("--api-url", required=True, help="Chat API URL (e.g. https://localhost/)")
    parser.add_argument("--email", required=True, help="Supabase email")
    parser.add_argument("--password", required=True, help="Supabase password")
    # options
    parser.add_argument("--session-file", default=".supabase-session.json", help="Path to cache session JSON (default: .supabase-session.json)")
    parser.add_argument("--env-file", default=".env", help="Path to .env with SUPABASE_URL and SUPABASE_ANON_KEY (default: .env)")
    parser.add_argument("--model", default="alibaba/tongyi-deepresearch-30b-a3b:free", help="Model name for the chat call")
    parser.add_argument("--prompt", default="answer 1+1=?", help="Prompt for the chat call")
    parser.add_argument("--insecure", action="store_true", help="Disable TLS verification (useful for https://localhost)")
    args = parser.parse_args()

    # Load .env (env vars override .env)
    env = load_dotenv(args.env_file)
    SUPABASE_URL = os.environ.get("SUPABASE_URL", env.get("SUPABASE_URL"))
    SUPABASE_ANON_KEY = os.environ.get("SUPABASE_ANON_KEY", env.get("SUPABASE_ANON_KEY"))
    if not SUPABASE_URL or not SUPABASE_ANON_KEY:
        print("Missing SUPABASE_URL / SUPABASE_ANON_KEY. Put them in .env or environment.", file=sys.stderr)
        sys.exit(1)

    AUTH_BASE = f"{SUPABASE_URL.rstrip('/')}/auth/v1"
    sess_path = pathlib.Path(args.session_file)

    # Load, validate, refresh or sign-in
    sess = load_session(sess_path)
    if not is_valid(sess):
        if sess and sess.get("refresh_token"):
            try:
                sess = sb_refresh(AUTH_BASE, SUPABASE_ANON_KEY, sess["refresh_token"])
            except Exception:
                sess = None  # fall through to password sign-in
        if not sess:
            sess = sb_sign_in_password(AUTH_BASE, SUPABASE_ANON_KEY, args.email, args.password)
        save_session(sess_path, sess)

    jwt = sess["access_token"]

    # Stream the request
    stream_chat(api_url=args.api_url, jwt=jwt, model=args.model, prompt=args.prompt, insecure_tls=args.insecure)

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nInterrupted.", file=sys.stderr)
        sys.exit(130)
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)
