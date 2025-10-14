import os, requests, json

url = "https://openrouter.ai/api/v1/chat/completions"
headers = {"Authorization": f"Bearer {os.environ['OPENROUTER_API_KEY']}", "Content-Type": "application/json"}
payload = {
    "model": "alibaba/tongyi-deepresearch-30b-a3b:free",
    "messages": [{"role": "user", "content": "answer 1+1=?"}],
    "stream": True,
}

with requests.post(url, headers=headers, json=payload, stream=True) as resp:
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
