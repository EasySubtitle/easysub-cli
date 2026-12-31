"""Python 3.10+. Quote or download only. No jobs are submitted."""
import json
import os
import sys
from urllib.request import Request, HTTPRedirectHandler, build_opener


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def request(path, body=None, binary=False):
    headers = {"User-Agent": "EasySub-Python-Example/0.3.0 (+https://easyssub.com/developers/)",
               "Authorization": "Bearer " + os.environ["EASYSUB_API_KEY"],
               "Content-Type": "application/json"}
    req = Request("https://easyssub.com/developer-api/v1/" + path,
                  json.dumps(body).encode() if body else None, headers)
    with build_opener(NoRedirect()).open(req, timeout=30) as response:
        if binary and response.headers.get_content_type() != "application/octet-stream":
            raise ValueError("Unexpected download")
        data = response.read()
        if not data:
            raise ValueError("Empty response")
        return data if binary else json.loads(data)


if __name__ == "__main__":
    if len(sys.argv) not in (2, 4) or (len(sys.argv) == 4 and not sys.argv[3].endswith(".srt")):
        sys.exit("python project.py PROJECT [TRACK output.srt]")
    pid = int(sys.argv[1])
    print(request("balance"))
    if len(sys.argv) == 2:
        print(request("quotes", dict(project_id=pid, operation="transcribe_translate",
                                     source_language="en-US", target_language="zh-Hans")))
    else:
        sid = int(sys.argv[2])
        version = request(f"projects/{pid}/tracks/{sid}")["version"]
        data = request("deliveries", dict(project_id=pid, track_id=sid, version=version,
                                          format="srt", content="bilingual", order="original_first"), True)
        with os.fdopen(os.open(sys.argv[3], os.O_CREAT | os.O_EXCL | os.O_WRONLY | getattr(os, "O_BINARY", 0), 0o600), "wb") as f:
            f.write(data)
        print("Saved", sys.argv[3])
