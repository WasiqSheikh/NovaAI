from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "NovaAI"
    database_url: str = "sqlite:///./novaai.db"
    groq_api_key: str = ""
    tavily_api_key: str = ""
    groq_model: str = "openai/gpt-oss-120b"
    groq_allowed_models: str = (
        "openai/gpt-oss-120b,openai/gpt-oss-20b,qwen/qwen3.8-27b"
    )

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    @property
    def allowed_model_list(self) -> list[str]:
        return [name.strip() for name in self.groq_allowed_models.split(",") if name.strip()]


settings = Settings()
