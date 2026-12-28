from langchain.messages import HumanMessage
from langchain_groq import ChatGroq
from langgraph.graph import END, START, MessagesState, StateGraph

from app.core.config import settings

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


def run_agent(message: str, model_name: str) -> str:
    agent = get_agent(model_name)
    result = agent.invoke({"messages": [HumanMessage(content=message)]})
    last_message = result["messages"][-1]
    content = last_message.content
    if isinstance(content, str):
        return content
    return str(content)
