import chromadb
import os
import sys

# Fallback legal context for courtroom when ChromaDB is unavailable
FALLBACK_LEGAL_CONTEXT = [
    {
        "document": """Indian Evidence Act, 1872 - Section 45: When the court has to form an opinion upon 
        a point of foreign law, or of science, or an art, or as to identity of hand-writing or finger 
        impressions, the opinions upon that point of persons specially skilled in such foreign law, 
        science or art are relevant facts. In criminal proceedings, expert evidence is crucial for 
        technical and scientific matters.""",
        "metadata": {"source": "Indian Evidence Act", "type": "legal_reference"},
        "similarity_score": 0.95
    },
    {
        "document": """Criminal Procedure Code - Section 308: Cases where bail in bailable offense can be 
        offered. When any person is accused of an offense punishable with imprisonment which may extend 
        to seven years or upwards but not to imprisonment for life, bail is a matter of right. The police 
        officer making the arrest may release such person on bail without need for court order.""",
        "metadata": {"source": "Criminal Procedure Code", "type": "legal_reference"},
        "similarity_score": 0.90
    },
    {
        "document": """Indian Penal Code - Section 304A: Causing death by negligence. Whoever causes death 
        by doing any rash or negligent act not amounting to culpable homicide, shall be punished with 
        imprisonment of either description for a term which may extend to two years, or with fine which 
        may extend to one thousand rupees, or with both. Negligence must be gross.""",
        "metadata": {"source": "Indian Penal Code", "type": "legal_reference"},
        "similarity_score": 0.88
    },
    {
        "document": """Bail Guidelines - Supreme Court Judgment: Bail is a right in a bailable offense and 
        a discretion in a non-bailable offense. The objective of bail is to ensure the accused's appearance 
        before the court. Factors like gravity of offense, nature of evidence, criminal antecedents, ties 
        to the community, and risk of flight are considered. Bail should not be refused merely on severity.""",
        "metadata": {"source": "Supreme Court", "type": "legal_reference"},
        "similarity_score": 0.92
    },
    {
        "document": """Witness Examination - Cross Examination: During cross-examination, counsel may put to 
        the witness any question which is relevant to the issues in the trial. The purpose is to test the 
        accuracy, credibility, and veracity of the witness's testimony. Leading questions are allowed during 
        cross-examination but not during examination-in-chief.""",
        "metadata": {"source": "Indian Evidence Act", "type": "legal_reference"},
        "similarity_score": 0.87
    }
]

# Initialize ChromaDB with error handling
try:
    chroma_client = chromadb.PersistentClient(path="./chroma_db")
    collection = chroma_client.get_or_create_collection(name="legal_documents")
except Exception as e:
    print(f"Warning: ChromaDB initialization failed: {e}")
    collection = None


def retrieve_similar_chunks(query, top_k=3):
    """
    Retrieve similar legal documents from ChromaDB.
    Falls back to sample legal context if ChromaDB is unavailable or empty.
    """
    # If ChromaDB is not available, use fallback immediately
    if collection is None:
        print("Using fallback legal context (ChromaDB unavailable)")
        return FALLBACK_LEGAL_CONTEXT[:top_k]
    
    try:
        from sentence_transformers import SentenceTransformer
        model = SentenceTransformer("all-MiniLM-L6-v2")
        
        query_embedding = model.encode(query).tolist()

        # Try to query ChromaDB
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=top_k
        )

        retrieved_chunks = []
        documents = results.get("documents", [[]])[0]
        metadatas = results.get("metadatas", [[]])[0]
        distances = results.get("distances", [[]])[0]

        seen_documents = set()

        for document, metadata, distance in zip(
            documents,
            metadatas,
            distances
        ):
            if document in seen_documents:
                continue

            seen_documents.add(document)

            retrieved_chunks.append({
                "document": document,
                "metadata": metadata if metadata else {},
                "similarity_score": round(1 - distance, 4)
            })

        # If ChromaDB returned results, return them
        if retrieved_chunks:
            return retrieved_chunks
            
    except Exception as e:
        print(f"Warning: ChromaDB query failed: {type(e).__name__}: {e}")
        print("Falling back to sample legal context")
    
    # Fallback to sample legal context if ChromaDB query fails or returns empty
    return FALLBACK_LEGAL_CONTEXT[:top_k]