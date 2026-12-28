import json

from langchain.tools import tool
from langchain_tavily import TavilySearch

from app.core.config import settings
from app.services.memory import search_past_messages


def build_tools(conversation_id: str):
    @tool
    def web_search(query: str) -> str:
        """Search the web for current events, news, and other time-sensitive facts.

        Use this only when the answer depends on up-to-date information.
        Do not use it for ordinary questions you can answer directly.
        """
        if not settings.tavily_api_key:
            return "Web search is unavailable because TAVILY_API_KEY is missing."

        search = TavilySearch(
            max_results=5,
            topic="general",
            tavily_api_key=settings.tavily_api_key,
        )
        result = search.invoke({"query": query})
        if isinstance(result, str):
            return result
        return json.dumps(result)

    @tool
    def recall_past_conversations(query: str) -> str:
        """Search earlier conversations for a keyword.

        Use this when the user refers to something from a past chat.
        Do not use it for facts that are already in the current conversation.
        """
        matches = search_past_messages(conversation_id, query, limit=5)
        if not matches:
            return "No matching messages found in past conversations."

        lines = []
        for index, match in enumerate(matches, start=1):
            lines.append(
                f"{index}. [{match['title']}] ({match['date']}) "
                f"{match['role']}: {match['content']}"
            )
        return "\n".join(lines)

    return [web_search, recall_past_conversations]
