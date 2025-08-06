from typing import Dict, Any, List, Annotated
from langgraph.graph import StateGraph
from pydantic import BaseModel
import os
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import HumanMessage, AIMessage, AnyMessage
from dotenv import load_dotenv

load_dotenv()

model = ChatGoogleGenerativeAI(model="gemini-2.0-flash", temperature=0)
import os
 

class AgentState(BaseModel):
    messages: List[AnyMessage] = []
    current_input: str = ""
    final_response: str = ""

async def process_input(state: AgentState) -> AgentState:
    state.messages.append(HumanMessage(content=state.current_input))
    return state

async def generate_response(state: AgentState) -> AgentState:
    messages = state.messages + [HumanMessage(content=state.current_input)]
    response = await model.ainvoke(messages)
    state.messages.append(AIMessage(content=response.content))
    state.final_response = response.content
    return state

def create_agent() :
    """Create the LangGraph agent workflow."""
    workflow = StateGraph(AgentState)

    # Define the nodes
    workflow.add_node("process_input", process_input)
    workflow.add_node("generate_response", generate_response)

    # Define the edges
    workflow.set_entry_point("process_input")
    workflow.add_edge("process_input", "generate_response")
    workflow.set_finish_point("generate_response")

    return workflow.compile()
