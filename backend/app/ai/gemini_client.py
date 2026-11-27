import time
import os
import re
from typing import Optional
from dotenv import load_dotenv
import httpx

# Load .env from current directory, backend directory, and root directory
load_dotenv()
_curr_dir = os.path.dirname(os.path.abspath(__file__))
_backend_env = os.path.join(os.path.dirname(os.path.dirname(_curr_dir)), ".env")
if os.path.exists(_backend_env):
    load_dotenv(_backend_env, override=False)
_root_env = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(_curr_dir))), ".env")
if os.path.exists(_root_env):
    load_dotenv(_root_env, override=False)

# Lazy client caches
_gemini_client = None
_groq_client = None


def get_gemini_client():
    """Retrieve or lazily initialize Google Gemini client."""
    global _gemini_client
    if _gemini_client is not None:
        return _gemini_client

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key.startswith("your_"):
        return None

    try:
        from google import genai
        from google.genai import types

        _gemini_client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(timeout=30000)
        )
        return _gemini_client
    except Exception as e:
        print(f"[LLM] Gemini client init warning: {e}")
        return None


def get_groq_client():
    """Retrieve or lazily initialize Groq client."""
    global _groq_client
    if _groq_client is not None:
        return _groq_client

    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key or api_key.startswith("your_"):
        return None

    try:
        from groq import Groq
        _groq_client = Groq(api_key=api_key, timeout=30.0)
        return _groq_client
    except Exception as e:
        print(f"[LLM] Groq client init warning: {e}")
        return None


def clean_json_text(text: str) -> str:
    """Strip markdown code block fences and surrounding whitespace from LLM output."""
    if not text:
        return "{}"
    cleaned = text.strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    return cleaned.strip()


def _call_gemini(prompt: str, model: Optional[str] = None, json_mode: bool = False) -> str:
    """Call Google Gemini with transient retry handling."""
    client = get_gemini_client()
    if not client:
        raise ValueError("GEMINI_API_KEY is not configured or invalid.")

    from google.genai import types

    target_model = model or os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite")
    config = None
    if json_mode:
        config = types.GenerateContentConfig(response_mime_type="application/json")

    kwargs = {
        "model": target_model,
        "contents": prompt,
    }
    if config:
        kwargs["config"] = config

    last_err = None
    for attempt in range(2):
        try:
            response = client.models.generate_content(**kwargs)
            text = response.text or ""
            return clean_json_text(text) if json_mode else text
        except Exception as e:
            last_err = e
            err_str = str(e)
            if attempt == 0 and any(code in err_str for code in ["503", "504", "429", "DEADLINE_EXCEEDED", "ResourceExhausted", "UNAVAILABLE"]):
                time.sleep(1.5)
                continue
            raise e
    raise last_err


def _call_groq(prompt: str, model: Optional[str] = None, json_mode: bool = False, system_prompt: Optional[str] = None) -> str:
    """Call Groq API with automatic fallback across available models."""
    client = get_groq_client()
    if not client:
        raise ValueError("GROQ_API_KEY is not configured or invalid.")

    preferred_model = model or os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
    # Candidate list in priority order
    candidate_models = [preferred_model]
    for m_cand in ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b", "llama-3.3-70b-versatile", "llama-3.1-8b-instant"]:
        if m_cand not in candidate_models:
            candidate_models.append(m_cand)

    messages = []
    if system_prompt:
        content = system_prompt
        if json_mode and "json" not in content.lower():
            content += " Output strictly valid JSON."
        messages.append({"role": "system", "content": content})
    elif json_mode:
        messages.append({"role": "system", "content": "You are a specialized JSON generator. Always return valid, well-formed JSON matching the user schema with no extra commentary."})

    messages.append({"role": "user", "content": prompt})

    last_err = None
    for target_model in candidate_models:
        try:
            kwargs = {
                "model": target_model,
                "messages": messages,
                "temperature": 0.5,
            }
            if json_mode:
                kwargs["response_format"] = {"type": "json_object"}

            chat_completion = client.chat.completions.create(**kwargs)
            text = chat_completion.choices[0].message.content or ""
            return clean_json_text(text) if json_mode else text
        except Exception as e:
            last_err = e
            err_str = str(e)
            if any(term in err_str.lower() for term in ["not exist", "not have access", "model_not_found", "404", "429", "rate_limit", "503", "unavailable"]):
                print(f"[LLM] Groq model '{target_model}' unavailable ({err_str[:60]}...). Trying next candidate...")
                continue
            raise e

    raise last_err


def generate_response(
    prompt: str,
    model: Optional[str] = None,
    json_mode: bool = False,
    system_prompt: Optional[str] = None,
) -> str:
    """Generate a response using Gemini as primary (or Groq), with automatic failover between them.
    
    If both fail or neither is configured, raises a clean RuntimeError rather than returning fake questions.
    """
    errors_list = []

    # Provider 1: Gemini
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    if gemini_key and not gemini_key.startswith("your_"):
        primary_model = model if model and "gemini" in model else os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
        backup_model = "gemini-3.1-flash-lite" if primary_model != "gemini-3.1-flash-lite" else "gemini-3.5-flash-lite"
        for gm in [primary_model, backup_model]:
            try:
                print(f"[LLM] Sending request to Gemini ({gm})...")
                return _call_gemini(prompt, model=gm, json_mode=json_mode)
            except Exception as e:
                err_msg = f"Gemini ({gm}) error: {e}"
                print(f"[LLM] {err_msg}.")
                errors_list.append(err_msg)
                time.sleep(1.0)

    # Provider 2: Groq (failover or primary)
    groq_key = os.getenv("GROQ_API_KEY", "").strip()
    if groq_key and not groq_key.startswith("your_"):
        try:
            target_model = model if model and ("llama" in model or "mixtral" in model or "gpt-oss" in model or "qwen" in model) else os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
            print(f"[LLM] Sending request to Groq ({target_model})...")
            return _call_groq(prompt, model=target_model, json_mode=json_mode, system_prompt=system_prompt)
        except Exception as e:
            err_msg = f"Groq error: {e}"
            print(f"[LLM] {err_msg}.")
            errors_list.append(err_msg)

    # If we reached here, both providers failed or are not configured
    error_summary = "; ".join(errors_list) if errors_list else "Neither GEMINI_API_KEY nor GROQ_API_KEY is configured in backend/.env"
    raise RuntimeError(f"AI Service is currently unavailable. ({error_summary}). Please configure GEMINI_API_KEY or GROQ_API_KEY.")
