from collections.abc import Iterator

from langchain.messages import AIMessage, AIMessageChunk, HumanMessage, SystemMessage
from langchain_groq import ChatGroq
from langgraph.graph import START, MessagesState, StateGraph
from langgraph.prebuilt import ToolNode, tools_condition

from app.core.config import settings
from app.services.tools import build_tools

SYSTEM_PROMPT = (
    "You are Nova AI, a helpful assistant. "
    "Search the web when the user asks for current or time-sensitive information. "
    "Use memory recall when the user refers to past conversations. "
    "Use document search when the user asks about uploaded documents. "
    "If document search finds no match, say that no document matches and do not invent an answer. "
    "Otherwise answer directly and do not call a tool."
)

_llms: dict[str, ChatGroq] = {}


def resolve_model(requested: str | None) -> str:
    if requested and requested in settings.allowed_model_list:
        return requested
    return settings.groq_model


def _get_llm(model_name: str) -> ChatGroq:
    if model_name not in _llms:
        _llms[model_name] = ChatGroq(
            model=model_name,
            api_key=settings.groq_api_key,
            temperature=0,
        )
    return _llms[model_name]


def _build_agent(model_name: str, conversation_id: str):
    tools = build_tools(conversation_id)
    llm_with_tools = _get_llm(model_name).bind_tools(tools)

    def chat_node(state: MessagesState):
        reply = llm_with_tools.invoke(state["messages"])
        return {"messages": [reply]}

    graph = StateGraph(MessagesState)
    graph.add_node("chat", chat_node)
    graph.add_node("tools", ToolNode(tools))
    graph.add_edge(START, "chat")
    graph.add_conditional_edges("chat", tools_condition)
    graph.add_edge("tools", "chat")
    return graph.compile()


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
    conversation_id: str,
) -> Iterator[str]:
    agent = _build_agent(model_name, conversation_id)
    messages = build_messages(history, user_message)
    for chunk in agent.stream(
        {"messages": messages},
        stream_mode="messages",
        version="v2",
    ):
        if chunk["type"] != "messages":
            continue
        message_chunk, metadata = chunk["data"]
        if metadata.get("langgraph_node") != "chat":
            continue
        if not isinstance(message_chunk, (AIMessage, AIMessageChunk)):
            continue
        if getattr(message_chunk, "tool_call_chunks", None) or getattr(message_chunk, "tool_calls", None):
            continue
        text = _chunk_text(message_chunk.content)
        if text:
            yield text
