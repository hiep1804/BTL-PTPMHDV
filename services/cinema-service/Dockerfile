FROM python:3.12-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc libpq-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt grpcio-tools==1.68.1

COPY proto ./proto
RUN python -m grpc_tools.protoc \
    -I proto \
    --python_out=/app \
    --grpc_python_out=/app \
    proto/cinema_booking.proto

COPY app ./app

ENV PYTHONPATH=/app

EXPOSE 5000 50051

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "5000"]
