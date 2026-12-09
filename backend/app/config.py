from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: str = "development"
    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/xenosites"
    frontend_origin: str = "http://localhost:3000"

    # Supabase Auth JWT verification (identity only; backend is single authz authority)
    supabase_jwt_issuer: str = "https://YOUR_PROJECT.supabase.co/auth/v1"
    supabase_jwt_audience: str = "authenticated"
    supabase_jwks_url: str = "https://YOUR_PROJECT.supabase.co/auth/v1/.well-known/jwks.json"
    supabase_jwt_secret: str = ""  # Optional HS256 fallback for local testing only

    # LLM Provider (custom | gemini | openai)
    llm_provider: str = "custom"
    custom_api_base_url: str = "https://api.openai.com/v1"
    custom_api_key: str = ""
    custom_api_model: str = "gpt-4o-mini"
    custom_api_headers: str = ""
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"

    # Storage & Revalidation
    revalidate_secret: str = "replace-me"
    billing_mode: str = "test"


settings = Settings()
