from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "NovaAI"
    database_url: str = "sqlite:///./novaai.db"
    groq_api_key: str = ""
    tavily_api_key: str = ""
    google_api_key: str = ""
    gemini_embedding_model: str = "gemini-embedding-001"
    chroma_path: str = "./chroma_db"
    groq_model: str = "openai/gpt-oss-120b"
    groq_allowed_models: str = (
        "openai/gpt-oss-120b,openai/gpt-oss-20b,qwen/qwen3.8-27b"
    )
    cors_origins: str = "http://127.0.0.1:3000,http://localhost:3000"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    @property
    def allowed_model_list(self) -> list[str]:
        return [name.strip() for name in self.groq_allowed_models.split(",") if name.strip()]

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
