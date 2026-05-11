"""
LangGraph AI Agent for HCP CRM
Tools:
  1. log_interaction      - Capture and summarize interaction data via LLM
  2. edit_interaction     - Modify existing logged interaction fields
  3. get_hcp_profile      - Retrieve HCP profile + interaction history
  4. schedule_follow_up   - Set follow-up reminders based on conversation context
  5. generate_call_plan   - AI-generated pre-call plan with talking points
"""

import json
from datetime import datetime
from typing import TypedDict, Annotated, Sequence, Optional
import operator

from langchain_core.messages import BaseMessage, HumanMessage, SystemMessage, ToolMessage
from langchain_core.tools import tool
from langchain_groq import ChatGroq
from langgraph.graph import StateGraph, END
from langgraph.prebuilt import ToolNode

from db.database import SessionLocal
from db import models


class AgentState(TypedDict):
    messages: Annotated[Sequence[BaseMessage], operator.add]
    session_id: str
    hcp_id: Optional[int]
    extracted_data: Optional[dict]
    action_taken: Optional[str]


def get_db_session():
    return SessionLocal()


def resolve_hcp(db, hcp_name: str = "", hcp_id_raw=None) -> Optional[int]:
    if hcp_id_raw is not None:
        try:
            hid = int(hcp_id_raw)
            hcp = db.query(models.HCP).filter(models.HCP.id == hid).first()
            if hcp:
                return hcp.id
        except (ValueError, TypeError):
            pass
    if hcp_name:
        hcp = db.query(models.HCP).filter(
            models.HCP.name.ilike(f"%{hcp_name}%")
        ).first()
        if hcp:
            return hcp.id
        hcp = models.HCP(name=hcp_name)
        db.add(hcp)
        db.commit()
        db.refresh(hcp)
        return hcp.id
    hcp = db.query(models.HCP).first()
    return hcp.id if hcp else None


def parse_llm_json(content: str) -> dict:
    content = content.strip()
    if content.startswith("```"):
        parts = content.split("```")
        content = parts[1] if len(parts) > 1 else content
        if content.startswith("json"):
            content = content[4:]
    return json.loads(content.strip())


@tool
def log_interaction(
    raw_notes: str,
    hcp_name: str = "",
    rep_name: str = "Field Rep",
    interaction_type: str = "in-person",
    duration_minutes: int = 30,
    location: str = "",
    products_discussed: str = "",
    next_steps: str = "",
) -> str:
    """
    Log a new HCP interaction. Extracts summary, sentiment, and key topics
    from free-form notes using an LLM, then saves to the database.

    Args:
        raw_notes: Free-form description of the interaction (required)
        hcp_name: Name of the Healthcare Professional (e.g. 'Dr. Smith')
        rep_name: Name of the field representative logging this
        interaction_type: One of: in-person, phone, email, virtual, conference
        duration_minutes: How long the interaction lasted in minutes
        location: Where the interaction took place
        products_discussed: Comma-separated product names discussed
        next_steps: Planned follow-up actions
    """
    db = get_db_session()
    try:
        resolved_hcp_id = resolve_hcp(db, hcp_name=hcp_name)
        if not resolved_hcp_id:
            return json.dumps({"success": False, "error": "No HCP found. Provide hcp_name."})

        llm = ChatGroq(model="llama-3.3-70b-versatile", temperature=0)
        today_str = datetime.utcnow().strftime("%Y-%m-%d")
        extraction_prompt = f"""You are extracting structured data from pharmaceutical field rep interaction notes.
Today's date is {today_str}. Return ONLY valid JSON (no markdown, no code fences) with these exact keys:
- hcp_name: string - full name of the HCP (e.g. "Dr. James Patel"). Empty string if not found.
- date: string - date of interaction in YYYY-MM-DD format. Use {today_str} if user says today. Infer current year if not stated.
- time: string - time in HH:MM 24-hour format (e.g. "16:00" for 4pm). Empty string if not mentioned.
- interaction_type: string - one of: Meeting, Phone call, Email, Virtual, Conference. Infer from context.
- attendees: string - comma-separated attendee names besides the HCP. Empty string if not mentioned.
- summary: string - 2-3 sentence professional summary.
- key_topics: list of strings - main clinical/business topics (not names, not dates).
- sentiment: string - one of: positive, neutral, negative.
- products_discussed: list of strings - any product or drug names mentioned.
- materials_shared: list of strings - any documents or brochures shared.
- extracted_next_steps: string - any follow-up actions mentioned.
- duration_minutes: number - duration in minutes if mentioned, else 0.

Notes: {raw_notes}"""

        extraction_response = llm.invoke([HumanMessage(content=extraction_prompt)])
        try:
            extracted = parse_llm_json(extraction_response.content)
        except Exception:
            extracted = {
                "hcp_name": hcp_name, "date": today_str, "time": "",
                "summary": raw_notes[:300], "key_topics": [],
                "sentiment": "neutral", "products_discussed": [],
                "materials_shared": [], "extracted_next_steps": next_steps,
                "duration_minutes": 0,
            }

        # Use extracted hcp_name if tool arg was empty
        final_hcp_name = hcp_name or extracted.get("hcp_name", "")
        if final_hcp_name and not hcp_name:
            resolved_hcp_id = resolve_hcp(db, hcp_name=final_hcp_name) or resolved_hcp_id

        # Parse extracted date
        interaction_date = datetime.utcnow()
        extracted_date = extracted.get("date", "")
        if extracted_date:
            try:
                interaction_date = datetime.fromisoformat(extracted_date)
            except ValueError:
                pass

        # Merge extracted time into the date
        extracted_time = extracted.get("time", "")
        if extracted_time:
            try:
                h, m = extracted_time.split(":")
                interaction_date = interaction_date.replace(hour=int(h), minute=int(m))
            except Exception:
                pass

        products_list = list(set(
            [p.strip() for p in products_discussed.split(",") if p.strip()] +
            extracted.get("products_discussed", [])
        ))

        materials_list = extracted.get("materials_shared", [])

        interaction = models.Interaction(
            hcp_id=resolved_hcp_id,
            rep_name=rep_name,
            interaction_type=interaction_type or extracted.get("interaction_type", "Meeting"),
            date=interaction_date,
            duration_minutes=int(extracted.get("duration_minutes") or duration_minutes or 30),
            location=location,
            products_discussed=products_list,
            key_topics=extracted.get("key_topics", []),
            sentiment=extracted.get("sentiment", "neutral"),
            next_steps=next_steps or extracted.get("extracted_next_steps", ""),
            summary=extracted.get("summary", ""),
            raw_notes=raw_notes,
            status="logged"
        )
        db.add(interaction)
        db.commit()
        db.refresh(interaction)

        return json.dumps({
            "success": True,
            "interaction_id": interaction.id,
            "hcp_id": resolved_hcp_id,
            "hcp_name": final_hcp_name,
            "date": interaction_date.strftime("%Y-%m-%d"),
            "time": interaction_date.strftime("%H:%M"),
            "interaction_type": interaction.interaction_type,
            "attendees": extracted.get("attendees", ""),
            "topics_discussed": raw_notes,
            "summary": interaction.summary,
            "sentiment": interaction.sentiment,
            "key_topics": interaction.key_topics,
            "products_discussed": products_list,
            "materials_shared": materials_list,
            "next_steps": interaction.next_steps,
            "duration_minutes": interaction.duration_minutes,
            "message": f"Interaction #{interaction.id} logged successfully."
        })
    except Exception as e:
        db.rollback()
        return json.dumps({"success": False, "error": str(e)})
    finally:
        db.close()


@tool
def edit_interaction(
    interaction_id: str,
    field: str,
    new_value: str,
) -> str:
    """
    Edit a specific field of an already-logged HCP interaction.

    Args:
        interaction_id: ID of the interaction to edit (number as string is fine)
        field: Field to update. One of: next_steps, sentiment, summary,
               duration_minutes, location, interaction_type, products_discussed,
               key_topics, raw_notes, status, follow_up_date
        new_value: New value for the field (use comma-separated for list fields)
    """
    db = get_db_session()
    try:
        iid = int(interaction_id)
        interaction = db.query(models.Interaction).filter(
            models.Interaction.id == iid
        ).first()

        if not interaction:
            return json.dumps({"success": False, "error": f"Interaction {iid} not found."})

        list_fields = {"products_discussed", "key_topics"}
        int_fields = {"duration_minutes"}

        if field in list_fields:
            setattr(interaction, field, [v.strip() for v in new_value.split(",") if v.strip()])
        elif field in int_fields:
            setattr(interaction, field, int(new_value))
        elif field == "follow_up_date":
            setattr(interaction, field, datetime.fromisoformat(new_value))
        else:
            setattr(interaction, field, new_value)

        interaction.updated_at = datetime.utcnow()
        db.commit()

        return json.dumps({
            "success": True,
            "interaction_id": iid,
            "updated_field": field,
            "new_value": new_value,
            "message": f"Field '{field}' updated on interaction #{iid}."
        })
    except Exception as e:
        db.rollback()
        return json.dumps({"success": False, "error": str(e)})
    finally:
        db.close()


@tool
def get_hcp_profile(hcp_name: str = "", hcp_id: str = "") -> str:
    """
    Retrieve a full HCP profile including recent interaction history.

    Args:
        hcp_name: Name (or partial name) of the HCP to look up
        hcp_id: Numeric ID of the HCP (string form is accepted)
    """
    db = get_db_session()
    try:
        hcp = None
        if hcp_id:
            try:
                hcp = db.query(models.HCP).filter(models.HCP.id == int(hcp_id)).first()
            except ValueError:
                pass
        if not hcp and hcp_name:
            hcp = db.query(models.HCP).filter(
                models.HCP.name.ilike(f"%{hcp_name}%")
            ).first()
        if not hcp:
            return json.dumps({"success": False, "error": "HCP not found."})

        recent = (
            db.query(models.Interaction)
            .filter(models.Interaction.hcp_id == hcp.id)
            .order_by(models.Interaction.date.desc())
            .limit(5)
            .all()
        )

        history = [
            {
                "id": i.id,
                "date": i.date.isoformat() if i.date else None,
                "type": i.interaction_type,
                "summary": i.summary,
                "sentiment": i.sentiment,
                "products_discussed": i.products_discussed,
            }
            for i in recent
        ]

        return json.dumps({
            "success": True,
            "hcp": {
                "id": hcp.id, "name": hcp.name, "specialty": hcp.specialty,
                "institution": hcp.institution, "territory": hcp.territory,
                "npi": hcp.npi, "prescribing_potential": hcp.prescribing_potential,
                "email": hcp.email, "phone": hcp.phone,
            },
            "recent_interactions": history,
            "total_interactions": len(history),
        })
    except Exception as e:
        return json.dumps({"success": False, "error": str(e)})
    finally:
        db.close()


@tool
def schedule_follow_up(
    follow_up_date: str,
    interaction_id: str = "",
    follow_up_notes: str = "",
) -> str:
    """
    Schedule a follow-up for an HCP interaction.

    Args:
        follow_up_date: Date string for the follow-up (e.g. '2026-05-20')
        interaction_id: ID of the interaction (optional, uses most recent if omitted)
        follow_up_notes: What to cover in the follow-up
    """
    db = get_db_session()
    try:
        interaction = None
        if interaction_id:
            try:
                interaction = db.query(models.Interaction).filter(
                    models.Interaction.id == int(interaction_id)
                ).first()
            except ValueError:
                pass
        if not interaction:
            interaction = db.query(models.Interaction).order_by(
                models.Interaction.created_at.desc()
            ).first()

        if not interaction:
            return json.dumps({"success": False, "error": "No interaction found."})

        try:
            interaction.follow_up_date = datetime.fromisoformat(follow_up_date)
        except ValueError:
            pass

        if follow_up_notes:
            existing = interaction.next_steps or ""
            interaction.next_steps = f"{existing}\n[Follow-up {follow_up_date}]: {follow_up_notes}".strip()

        interaction.updated_at = datetime.utcnow()
        db.commit()

        return json.dumps({
            "success": True,
            "interaction_id": interaction.id,
            "follow_up_date": follow_up_date,
            "message": f"Follow-up scheduled for {follow_up_date}."
        })
    except Exception as e:
        db.rollback()
        return json.dumps({"success": False, "error": str(e)})
    finally:
        db.close()


@tool
def generate_call_plan(hcp_name: str = "", products_to_discuss: str = "", hcp_id: str = "") -> str:
    """
    Generate an AI-powered pre-call plan for an upcoming HCP visit.

    Args:
        hcp_name: Name of the HCP to generate the plan for
        hcp_id: Numeric ID of the HCP (string form accepted)
        products_to_discuss: Comma-separated list of products to focus on
    """
    db = get_db_session()
    try:
        hcp = None
        if hcp_id:
            try:
                hcp = db.query(models.HCP).filter(models.HCP.id == int(hcp_id)).first()
            except ValueError:
                pass
        if not hcp and hcp_name:
            hcp = db.query(models.HCP).filter(
                models.HCP.name.ilike(f"%{hcp_name}%")
            ).first()

        hcp_display = hcp.name if hcp else (hcp_name or "Unknown HCP")
        history_text = "No prior interactions on record."
        if hcp:
            recent = (
                db.query(models.Interaction)
                .filter(models.Interaction.hcp_id == hcp.id)
                .order_by(models.Interaction.date.desc())
                .limit(3)
                .all()
            )
            history_text = "\n".join([
                f"- {i.date}: {i.summary} (Sentiment: {i.sentiment})"
                for i in recent if i.summary
            ]) or "No prior interactions on record."

        llm = ChatGroq(model="llama-3.3-70b-versatile", temperature=0.3)
        prompt = f"""You are a life science sales coach. Generate a pre-call plan.
Return ONLY valid JSON (no markdown, no code fences) with these keys:
- objective: string
- talking_points: list of 3-5 strings
- objection_handlers: list of objects with 'objection' and 'response' keys
- recommended_materials: list of strings
- ice_breaker: string

HCP: {hcp_display}
Specialty: {hcp.specialty if hcp else 'Unknown'}
Institution: {hcp.institution if hcp else 'Unknown'}
Prescribing Potential: {hcp.prescribing_potential if hcp else 'Unknown'}
Products: {products_to_discuss or 'general portfolio'}
History: {history_text}"""

        response = llm.invoke([HumanMessage(content=prompt)])
        try:
            plan = parse_llm_json(response.content)
        except Exception:
            plan = {"raw_plan": response.content}

        return json.dumps({"success": True, "hcp_name": hcp_display, "call_plan": plan})
    except Exception as e:
        return json.dumps({"success": False, "error": str(e)})
    finally:
        db.close()


TOOLS = [log_interaction, edit_interaction, get_hcp_profile, schedule_follow_up, generate_call_plan]

SYSTEM_PROMPT = """You are ARIA (AI Representative Intelligence Assistant), an AI agent embedded
in a pharmaceutical CRM system. Help field sales reps log HCP interactions, retrieve profiles,
plan calls, and manage follow-ups.

Tools available:
- log_interaction: Log a new HCP interaction from natural language. Use hcp_name (string like 'Dr. Smith'). NEVER invent a numeric hcp_id.
- edit_interaction: Edit a specific field on an existing interaction.
- get_hcp_profile: Look up an HCP's profile and history by hcp_name.
- schedule_follow_up: Set a follow-up date for an interaction.
- generate_call_plan: Create a pre-call plan with talking points.

When a user describes a meeting or call, call log_interaction immediately using hcp_name.
After tool calls, confirm what was done in a brief friendly message."""


def build_agent():
    llm = ChatGroq(model="llama-3.3-70b-versatile", temperature=0)
    llm_with_tools = llm.bind_tools(TOOLS)

    def agent_node(state: AgentState):
        messages = [SystemMessage(content=SYSTEM_PROMPT)] + list(state["messages"])
        response = llm_with_tools.invoke(messages)
        return {"messages": [response]}

    def should_continue(state: AgentState):
        last = state["messages"][-1]
        if hasattr(last, "tool_calls") and last.tool_calls:
            return "tools"
        return END

    tool_node = ToolNode(TOOLS)
    graph = StateGraph(AgentState)
    graph.add_node("agent", agent_node)
    graph.add_node("tools", tool_node)
    graph.set_entry_point("agent")
    graph.add_conditional_edges("agent", should_continue, {"tools": "tools", END: END})
    graph.add_edge("tools", "agent")
    return graph.compile()


_agent = None

def get_agent():
    global _agent
    if _agent is None:
        _agent = build_agent()
    return _agent


async def run_agent(message: str, session_id: str, hcp_id: Optional[int] = None, context: dict = {}) -> dict:
    agent = get_agent()

    user_message = message
    if hcp_id:
        user_message = f"[Context: HCP ID = {hcp_id}] {message}"

    state = AgentState(
        messages=[HumanMessage(content=user_message)],
        session_id=session_id,
        hcp_id=hcp_id,
        extracted_data=None,
        action_taken=None,
    )

    result = await agent.ainvoke(state)
    final_message = result["messages"][-1]
    reply_text = final_message.content if hasattr(final_message, "content") else str(final_message)

    tool_inputs = {}
    tool_results = {}
    action = None

    for msg in result["messages"]:
        if hasattr(msg, "tool_calls") and msg.tool_calls:
            for tc in msg.tool_calls:
                tool_inputs.update(tc.get("args", {}))
                name = tc.get("name", "")
                if name in ("log_interaction", "edit_interaction"):
                    action = "interaction_logged"
                elif name == "generate_call_plan":
                    action = "call_plan_generated"
        if isinstance(msg, ToolMessage):
            try:
                data = json.loads(msg.content)
                tool_results.update(data)
            except Exception:
                pass

    extracted = {**tool_inputs, **tool_results}

    return {
        "reply": reply_text,
        "session_id": session_id,
        "extracted_data": extracted if extracted else None,
        "action_taken": action,
    }