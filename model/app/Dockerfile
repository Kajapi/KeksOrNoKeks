FROM python:3.11-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
RUN pip install --no-cache-dir --only-binary=:all: tflite-runtime==2.14.0 numpy==1.26.4 "Pillow>=11,<14"
WORKDIR /app
COPY server.py quota.py .
USER 10001:10001
CMD ["python", "-u", "server.py"]
