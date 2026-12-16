from typing import TypedDict, List, Dict, Any
from langgraph.graph import StateGraph, END
from app.services.memory_service import memory_service

class ClinicalAgentState(TypedDict):
    patient_id: str
    age: int
    is_female: bool
    creatinine: float
    proposed_drugs: List[str]
    patient_history: Dict[str, Any]
    guideline_context: str
    requires_doctor_approval: bool
    agent_status: str

def retrieve_memory_node(state: ClinicalAgentState) -> ClinicalAgentState:
    state["patient_history"] = memory_service.get_patient_history(state["patient_id"])
    state["agent_status"] = "Memory Retrieved"
    return state

def guideline_rag_node(state: ClinicalAgentState) -> ClinicalAgentState:
    query = f"{' '.join(state['proposed_drugs'])} creatinine {state['creatinine']}"
    state["guideline_context"] = memory_service.query_kdigo_guideline(query)
    state["agent_status"] = "Guideline Grounded"
    return state

def hitl_gate_node(state: ClinicalAgentState) -> ClinicalAgentState:
    state["requires_doctor_approval"] = True
    state["agent_status"] = "Awaiting Attending Physician Sign-Off (HITL Interrupt)"
    return state

workflow = StateGraph(ClinicalAgentState)
workflow.add_node("retrieve_memory", retrieve_memory_node)
workflow.add_node("guideline_rag", guideline_rag_node)
workflow.add_node("hitl_gate", hitl_gate_node)

workflow.set_entry_point("retrieve_memory")
workflow.add_edge("retrieve_memory", "guideline_rag")
workflow.add_edge("guideline_rag", "hitl_gate")
workflow.add_edge("hitl_gate", END)

clinical_agent_graph = workflow.compile()
