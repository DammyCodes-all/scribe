# CBT-TQS scoring service (spec section 8.1).
# Python + FastAPI + sentence-transformers (all-MiniLM-L6-v2).
# For low-memory hosts use an ONNX or quantised build (see README).
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
    && python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('all-MiniLM-L6-v2')"

COPY . .

EXPOSE 8000

CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
