from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from agent import create_agent, AgentState
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Initialize FastAPI app
app = FastAPI(
    title="VS Code Agent AI Service",
    description="AI assistant service for VS Code using Gemini and LangGraph",
    version="0.1.0"
)

# Create the agent workflow
agent = create_agent()

class ChatRequest(BaseModel):
    """
    Request model for chat interactions.
    """
    input: str

class ChatResponse(BaseModel):
    """
    Response model for chat interactions.
    """
    response: str
    conversation_id: str

@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest) -> ChatResponse:
    """
    Handle chat requests and return AI responses using the LangGraph agent.
    """
    try:
        # Initialize state
        state = AgentState(messages=[], current_input=request.input)
        
        # Run the agent
        final_state = await agent.invoke(state)
        
        # Return response
        return ChatResponse(
            response=final_state.final_response,
            conversation_id="session-1"  # In a real app, generate unique IDs
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
