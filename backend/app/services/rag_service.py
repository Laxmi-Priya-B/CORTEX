import os
import json
from functools import lru_cache
from fastapi import HTTPException
from openai import OpenAI
from dotenv import load_dotenv
from app.services.chat_history_service import save_chat
from app.services.retrieval_service import retrieve_similar_chunks

load_dotenv()


@lru_cache(maxsize=1)
def get_openrouter_client():
    api_key = os.getenv("OPENROUTER_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="OPENROUTER_API_KEY is not configured.",
        )

    return OpenAI(
        api_key=api_key,
        base_url="https://openrouter.ai/api/v1",
    )


def generate_legal_answer(query):
    client = get_openrouter_client()

    retrieved_chunks = retrieve_similar_chunks(query)

    context = "\n\n".join(
        [chunk["document"] for chunk in retrieved_chunks]
    )

    prompt = f"""
You are an expert AI legal assistant specialized in Indian law.

Answer clearly, professionally, and ONLY from the provided legal context.

Rules:
- Do not hallucinate
- Do not invent laws or sections
- Keep answers concise and structured
- Use bullet points when appropriate
- Mention section names if available
- Avoid repeating the same information
- If answer is not found, say:
"I could not find sufficient legal support in the retrieved documents."

LEGAL CONTEXT:
{context}

USER QUESTION:
{query}

ANSWER:
"""

    response = client.chat.completions.create(
        model="poolside/laguna-xs.2:free",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.2
    )

    sources = []

    seen_sources = set()

    for chunk in retrieved_chunks:

        metadata = chunk.get("metadata", {})

        source_file = metadata.get("source_file", "Unknown")
        chunk_number = metadata.get("chunk_number", "Unknown")

        source_key = (source_file, chunk_number)

        if source_key not in seen_sources:

            seen_sources.add(source_key)

            sources.append({
                "file": source_file,
                "chunk": chunk_number
            })

    chat_data = {
        "query": query,
        "answer": response.choices[0].message.content.strip(),
        "sources": sources
    }

    save_chat(chat_data)

    return {
        "query": query,
        "answer": response.choices[0].message.content.strip(),
        "sources": sources
    }

def analyze_contract_with_llm(contract_text):
    client = get_openrouter_client()

    prompt = f"""
You are an expert legal contract analysis AI.

First determine whether the uploaded document is a legal contract or agreement.

If the document is NOT a contract, return ONLY:

{
  "error": "Uploaded document is not a legal contract."
}

Otherwise:

Analyze the contract and return STRICT JSON only.

Rules:
- Return ONLY valid JSON
- Do not use markdown
- Do not wrap response in ```json
- Do not include explanations
- Ensure all keys and strings use double quotes
- Output must be directly parseable by json.loads()

Return format:

{{
  "summary": {{
    "clausesDetected": number,
    "criticalRisks": number,
    "complianceScore": number,
    "status": "string"
  }},
  "points": [
    "point 1",
    "point 2"
  ],
  "clauses": [
    {{
      "type": "string",
      "title": "string",
      "risk": "High/Medium/Low",
      "section": "string",
      "status": "string",
      "description": "string"
    }}
  ]
}}

CONTRACT:
{contract_text}
"""

    response = client.chat.completions.create(
        model="poolside/laguna-xs.2:free",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.2
    )

    content = response.choices[0].message.content.strip()

    try:
        return json.loads(content)

    except Exception as e:

        print("JSON PARSE ERROR:")
        print(content)

        return {
            "summary": {
                "clausesDetected": 0,
                "criticalRisks": 0,
                "complianceScore": 0,
                "status": "Parsing Failed"
            },

            "points": [
                "Model returned invalid JSON output."
            ],

            "clauses": []
        }
    


def analyze_judgment_with_llm(case_text):
    client = get_openrouter_client()

    retrieved_chunks = retrieve_similar_chunks(case_text)

    context = "\n\n".join(
        [chunk["document"] for chunk in retrieved_chunks]
    )

    prompt = f"""
You are an expert AI legal judgment prediction system.

Analyze the following legal case using the retrieved legal precedents.

Return STRICT JSON only.

Rules:
- Return ONLY valid JSON
- No markdown
- No explanations
- Output must be parseable using json.loads()
- Use retrieved precedents while generating prediction
- Do not invent unsupported legal reasoning

Return format:

{{
  "caseType": "string",
  "predictedOutcome": "string",
  "confidence": number,
  "riskLevel": "Low/Medium/High",

  "reasoning": [
    "reason 1",
    "reason 2"
  ],

  "precedents": [
    {{
      "case": "string",
      "similarity": number,
      "outcome": "string"
    }}
  ],

  "factors": [
    {{
      "name": "string",
      "score": number
    }}
  ]
}}

SIMILAR LEGAL PRECEDENTS:
{context}

CASE:
{case_text}
"""

    response = client.chat.completions.create(
        model="poolside/laguna-xs.2:free",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.2
    )

    content = response.choices[0].message.content.strip()

    try:
        return json.loads(content)

    except Exception:

        print("JSON PARSE ERROR:")
        print(content)

        return {
            "caseType": "Unknown",
            "predictedOutcome": "Prediction Failed",
            "confidence": 0,
            "riskLevel": "Unknown",
            "reasoning": [
                "Model returned invalid JSON."
            ],
            "precedents": [],
            "factors": []
        }
    

def analyze_case_risk(case_text):
    client = get_openrouter_client()

    retrieved_chunks = retrieve_similar_chunks(case_text, top_k=5)

    context = "\n\n".join(
        [chunk["document"] for chunk in retrieved_chunks]
    )

    prompt = f"""
You are an expert AI legal risk assessor. Using the provided case text and retrieved legal precedents, analyze litigation risk and return STRICT JSON only.

Rules:
- Return ONLY valid JSON
- No markdown or extra text
- Output must be parseable with json.loads()

Return format:

{{
    "risk_score": number,
    "risk_level": "Low|Medium|High",
    "case_strength": "string",
    "analysis_summary": "string",
    "key_risk_factors": [
        {{"title":"string","description":"string"}}
    ],
    "evidence_strength": {{"witnesses":"Low/Medium/High", "documents":"Low/Medium/High"}},
    "similar_precedents": [
        {{"case":"string","citation":"string","similarity":number}}
    ],
    "recommendations": "string"
}}

RETRIEVED_PRECEDENTS:
{context}

CASE_TEXT:
{case_text}
"""

    response = client.chat.completions.create(
        model="poolside/laguna-xs.2:free",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.2
    )

    content = response.choices[0].message.content.strip()

    try:
        return json.loads(content)

    except Exception:
        print("JSON PARSE ERROR (case risk):")
        print(content)
        return {
            "risk_score": 0,
            "risk_level": "Unknown",
            "case_strength": "Unknown",
            "analysis_summary": "Model returned invalid JSON.",
            "key_risk_factors": [],
            "evidence_strength": {},
            "similar_precedents": [],
            "recommendations": "Analysis failed."
        }
    


def generate_courtroom_opening(case_text, role):
    client = get_openrouter_client()

    retrieved_chunks = retrieve_similar_chunks(case_text)

    context = "\n\n".join(
        [chunk["document"] for chunk in retrieved_chunks]
    )

    opponent_role = (
        "Prosecutor"
        if role.lower() == "defense"
        else "Defense Counsel"
    )

    prompt = f"""
You are an AI courtroom simulation system.

The user selected the role:
{role}

Generate:
1. Judge opening statement (calling the case, confirming appearances, preliminary questions)
2. an opening argument from the opposing counsel
3. judge focus points for the courtroom session

Use the retrieved legal precedents while reasoning.

Return STRICT JSON only.

Rules:
- Return ONLY valid JSON
- No markdown
- No explanations
- Output must be parseable using json.loads()

Return format:

{{
  "caseTitle": "string",

  "judgeOpening": {{
    "speaker": "Judge",
    "message": "string"
  }},

  "openingArgument": {{
    "speaker": "{opponent_role}",
    "message": "string"
  }},

  "judgeContext": {{
    "focusPoints": [
      "point 1",
      "point 2"
    ]
  }}
}}

SIMILAR LEGAL PRECEDENTS:
{context}

CASE:
{case_text}
"""

    response = client.chat.completions.create(
        model="poolside/laguna-xs.2:free",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.3
    )

    content = response.choices[0].message.content.strip()

    try:
        return json.loads(content)

    except Exception:

        print("JSON PARSE ERROR:")
        print(content)

        return {
            "caseTitle": "Unknown Case",

            "judgeOpening": {
                "speaker": "Judge",
                "message": "This court is now in session. The case is called. Counsel, state your appearances and confirm you are ready to proceed."
            },

            "openingArgument": {
                "speaker": opponent_role,
                "message": "Unable to generate opening argument."
            },

            "judgeContext": {
                "focusPoints": [
                    "Courtroom simulation initialized."
                ]
            }
        }
    



def generate_courtroom_turn(
    role,
    user_message,
    history,
    case_context
):
    client = get_openrouter_client()

    opponent_role = (
        "Prosecutor"
        if role.lower() == "defense"
        else "Defense Counsel"
    )

    prompt = f"""
You are an AI courtroom simulation system.

The user is acting as:
{role}

You are acting as:
{opponent_role}

Continue the courtroom debate professionally.

Generate:
1. Opponent rebuttal
2. Judge evaluation of BOTH sides in this round (user vs opponent)
3. Performance score

Return STRICT JSON only.

Rules:
- Return ONLY valid JSON
- No markdown
- No explanations
- Output must be parseable using json.loads()

Return format:

{{
  "aiResponse": {{
    "speaker": "{opponent_role}",
    "message": "string"
  }},

  "judgeFeedback": {{
        "logic": "string",
        "evidenceUsage": "string",
        "legalStrength": "string",
        "overallFeedback": "string",
        "roundWinner": "user" | "opponent" | "tie",
        "score": number
  }}
}}

CASE CONTEXT:
{case_context}

COURTROOM HISTORY:
{history}

USER ARGUMENT:
{user_message}
"""

    response = client.chat.completions.create(
        model="poolside/laguna-xs.2:free",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.4
    )

    content = response.choices[0].message.content.strip()

    try:
        return json.loads(content)

    except Exception:

        print("JSON PARSE ERROR:")
        print(content)

        return {
            "aiResponse": {
                "speaker": opponent_role,
                "message": "Unable to generate rebuttal."
            },

            "judgeFeedback": {
                "logic": "Courtroom evaluation failed.",
                "evidenceUsage": "Courtroom evaluation failed.",
                "legalStrength": "Courtroom evaluation failed.",
                "overallFeedback": "Courtroom evaluation failed.",
                "roundWinner": "tie",
                "score": 0
            }
        }


def generate_courtroom_summary(
    role,
    history,
    case_context
):
    client = get_openrouter_client()

    opponent_role = (
        "Prosecutor"
        if role.lower() == "defense"
        else "Defense Counsel"
    )

    prompt = f"""
You are an AI courtroom simulation system.

The user is acting as:
{role}

The AI opponent is:
{opponent_role}

Generate a FINAL courtroom summary of the debate so far.

The judge must:
- summarize each side's strongest points
- summarize each side's weakest points
- identify the most persuasive legal reasoning and evidence usage (if any)
- decide the overall winner based on logic, evidence usage, and legal strength
- provide actionable feedback for the user

Return STRICT JSON only.

Rules:
- Return ONLY valid JSON
- No markdown
- No explanations
- Output must be parseable using json.loads()

Return format:

{{
  "winner": "user" | "opponent" | "tie",
  "score": number,
  "summary": "string",
  "userStrengths": ["string"],
  "userWeaknesses": ["string"],
  "opponentStrengths": ["string"],
  "opponentWeaknesses": ["string"],
  "actionableAdvice": ["string"]
}}

CASE CONTEXT:
{case_context}

COURTROOM HISTORY:
{history}
"""

    response = client.chat.completions.create(
        model="poolside/laguna-xs.2:free",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.3
    )

    content = response.choices[0].message.content.strip()

    try:
        return json.loads(content)

    except Exception:

        print("JSON PARSE ERROR:")
        print(content)

        return {
            "winner": "tie",
            "score": 0,
            "summary": "Unable to generate final courtroom summary.",
            "userStrengths": [],
            "userWeaknesses": [],
            "opponentStrengths": [],
            "opponentWeaknesses": [],
            "actionableAdvice": []
        }
