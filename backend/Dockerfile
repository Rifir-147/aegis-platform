FROM python:3.11-slim

WORKDIR /app

# Install system dependencies for asyncpg and building wheels
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
# Ensure asyncpg is installed for postgres connections
RUN pip install --no-cache-dir asyncpg

COPY . .

# Expose backend port
EXPOSE 8000

# Run FastAPI via Uvicorn
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
