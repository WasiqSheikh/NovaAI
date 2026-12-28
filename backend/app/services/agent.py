from collections.abc import Iterator

from langchain.messages import AIMessage, HumanMessage, SystemMessage
from langchain_groq import ChatGroq
from langgraph.graph import END, START, MessagesState, StateGraph

from app.core.config import settings

SYSTEM_PROMPT = (
    "You are Nova AI, a helpful assistant. "
    "Later you will get web search and document tools. "
    "For now, answer from the conversation only."
)

_agents: dict[str, object] = {}


def resolve_model(requested: str | None) -> str:
    if requested and requested in settings.allowed_model_list:
        return requested
    return settings.groq_model


def _build_agent(model_name: str):
    llm = ChatGroq(
        model=model_name,
        api_key=settings.groq_api_key,
        temperature=0,
    )

    def chat_node(state: MessagesState):
        reply = llm.invoke(state["messages"])
        return {"messages": [reply]}

    graph = StateGraph(MessagesState)
    graph.add_node("chat", chat_node)
    graph.add_edge(START, "chat")
    graph.add_edge("chat", END)
    return graph.compile()


def get_agent(model_name: str):
    if model_name not in _agents:
        _agents[model_name] = _build_agent(model_name)
    return _agents[model_name]


def build_messages(
    history: list[HumanMessage | AIMessage],
    user_message: str,
) -> list[SystemMessage | HumanMessage | AIMessage]:
    return [SystemMessage(content=SYSTEM_PROMPT), *history, HumanMessage(content=user_message)]


def _chunk_text(content: object) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts: list[str] = []
        for item in content:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict) and item.get("type") == "text":
                parts.append(str(item.get("text", "")))
        return "".join(parts)
    return str(content) if content else ""


def stream_agent(
    history: list[HumanMessage | AIMessage],
    user_message: str,
    model_name: str,
) -> Iterator[str]:
    agent = get_agent(model_name)
    messages = build_messages(history, user_message)
    for chunk in agent.stream(
        {"messages": messages},
        stream_mode="messages",
        version="v2",
    ):
        if chunk["type"] != "messages":
            continue
        message_chunk, _metadata = chunk["data"]
        text = _chunk_text(message_chunk.content)
        if text:
            yield text
