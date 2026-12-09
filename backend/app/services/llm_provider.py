import json
import httpx
from app.config import settings


def _normalize_url(base_url: str) -> str:
    cleaned = base_url.strip().rstrip("/")
    if cleaned.endswith("/chat/completions"):
        return cleaned
    return f"{cleaned}/chat/completions"


async def call_llm_json(system_prompt: str, user_prompt: str, max_tokens: int = 512) -> dict:
    """Calls Custom OpenAI-compatible, OpenAI, or Gemini API server-side."""
    provider = settings.llm_provider.lower()

    if provider == "gemini" and settings.gemini_api_key:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{settings.gemini_model}:generateContent?key={settings.gemini_api_key}"
        )
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(
                url,
                json={
                    "contents": [{"parts": [{"text": f"{system_prompt}\n\n{user_prompt}"}]}],
                    "generationConfig": {
                        "temperature": 0.2,
                        "responseMimeType": "application/json",
                        "maxOutputTokens": max_tokens,
                    },
                },
            )
            resp.raise_for_status()
            text = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(text)

    base_url = (
        "https://api.openai.com/v1"
        if provider == "openai"
        else settings.custom_api_base_url
    )
    api_key = settings.openai_api_key if provider == "openai" else settings.custom_api_key
    model = settings.openai_model if provider == "openai" else settings.custom_api_model

    headers = {"Content-Type": "application/json"}
    if settings.custom_api_headers:
        try:
            extra = json.loads(settings.custom_api_headers)
            if isinstance(extra, dict):
                headers.update({str(k): str(v) for k, v in extra.items()})
        except json.JSONDecodeError:
            pass
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(
            _normalize_url(base_url),
            headers=headers,
            json={
                "model": model,
                "temperature": 0.2,
                "max_tokens": max_tokens,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            },
        )
        resp.raise_for_status()
        content = resp.json()["choices"][0]["message"]["content"]
        start = content.find("{")
        end = content.rfind("}")
        return json.loads(content[start : end + 1])
