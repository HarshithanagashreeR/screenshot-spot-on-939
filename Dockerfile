FROM python:3.13.18-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 QUANTUMMIND_DATA_DIR=/data/quantummind
WORKDIR /app
COPY requirements.lock .
RUN pip install --no-cache-dir --extra-index-url https://download.pytorch.org/whl/cpu -r requirements.lock
COPY backend ./backend
COPY configs ./configs
COPY scripts ./scripts
# Supply the source revision at image creation; source metadata can otherwise be unavailable.
ARG SOURCE_GIT_SHA=unavailable
ENV QUANTUMMIND_GIT_SHA=$SOURCE_GIT_SHA
RUN useradd --uid 10001 --create-home researcher && mkdir -p /data/quantummind && chown researcher:researcher /data/quantummind
USER researcher
EXPOSE 8000
CMD ["python", "-m", "uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
