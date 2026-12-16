from typing import TypedDict, List, Dict, Any
from langgraph.graph import StateGraph, END
from vector_memory import ClinicalMemoryEngine

memory_engine = ClinicalMemoryEngine()

# ১. LangGraph Agent State Definition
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

# ২. Graph Nodes
def retrieve_longitudinal_memory_node(state: ClinicalAgentState) -> ClinicalAgentState:
    """Node 1: SQLite থেকে রোগীর অতীত ইতিহাস ও অ্যালার্জি সংগ্রহ"""
    history = memory_engine.get_patient_longitudinal_history(state["patient_id"])
    state["patient_history"] = history
    state["agent_status"] = "Memory Retrieved"
    return state

def rag_guideline_check_node(state: ClinicalAgentState) -> ClinicalAgentState:
    """Node 2: Vector Store থেকে KDIGO ক্লিনিক্যাল গাইডলাইন রিট্রিভ করা"""
    query = f"{' '.join(state['proposed_drugs'])} creatinine {state['creatinine']}"
    guideline = memory_engine.query_kdigo_guideline(query)
    state["guideline_context"] = guideline
    state["agent_status"] = "Guideline Grounded"
    return state

def human_in_the_loop_gate_node(state: ClinicalAgentState) -> ClinicalAgentState:
    """Node 3: Mandatory Doctor Approval Interrupt Gate"""
    state["requires_doctor_approval"] = True
    state["agent_status"] = "Awaiting Attending Physician Sign-Off (HITL Interrupt)"
    return state

# ৩. Build Cyclic StateGraph
workflow = StateGraph(ClinicalAgentState)
workflow.add_node("retrieve_memory", retrieve_longitudinal_memory_node)
workflow.add_node("guideline_rag", rag_guideline_check_node)
workflow.add_node("hitl_gate", human_in_the_loop_gate_node)

workflow.set_entry_point("retrieve_memory")
workflow.add_edge("retrieve_memory", "guideline_rag")
workflow.add_edge("guideline_rag", "hitl_gate")
workflow.add_edge("hitl_gate", END)

clinical_agent_graph = workflow.compile()

if __name__ == "__main__":
    sample_state = {
        "patient_id": "P-101",
        "age": 68,
        "is_female": False,
        "creatinine": 1.4,
        "proposed_drugs": ["Clarithromycin", "Atorvastatin"],
        "patient_history": {},
        "guideline_context": "",
        "requires_doctor_approval": False,
        "agent_status": "Initialized"
    }
    res = clinical_agent_graph.invoke(sample_state)
    print("[✓] LangGraph Execution Result:", res["agent_status"])
    print("[✓] Retrieved Guideline:", res["guideline_context"])
