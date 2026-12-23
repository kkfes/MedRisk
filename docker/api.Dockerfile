FROM python:3.11-slim
WORKDIR /app
COPY src/requirements.lock src/
RUN pip install --no-cache-dir -r src/requirements.lock
COPY src src
COPY models models
RUN useradd --system medrisk
USER medrisk
WORKDIR /app/src
EXPOSE 8000
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s CMD \
  ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=4)"]
CMD ["sh", "-c", "alembic upgrade head && exec uvicorn app.main:create_app --factory --host 0.0.0.0 --port 8000"]
