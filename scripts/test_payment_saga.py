import pika
import json

def send_test_order():
    connection = pika.BlockingConnection(pika.ConnectionParameters(host='localhost'))
    channel = connection.channel()

    # Khai báo exchange và queue (giống trong Java)
    EXCHANGE = "movie.booking.exchange"
    ORDER_CREATED_QUEUE = "order.created.queue"
    ROUTING_KEY = "order.created"

    channel.exchange_declare(exchange=EXCHANGE, exchange_type='direct', durable=True)
    channel.queue_declare(queue=ORDER_CREATED_QUEUE, durable=True)
    channel.queue_bind(exchange=EXCHANGE, queue=ORDER_CREATED_QUEUE, routing_key=ROUTING_KEY)

    # Dữ liệu giả lập
    message = {
        "bookingId": "550e8400-e29b-41d4-a716-446655440000",
        "amount": 150000.0,
        "userId": "user-123"
    }

    channel.basic_publish(
        exchange=EXCHANGE,
        routing_key=ROUTING_KEY,
        body=json.dumps(message),
        properties=pika.BasicProperties(content_type='application/json')
    )

    print(f" [x] Sent mock order created: {message}")
    connection.close()

if __name__ == "__main__":
    try:
        send_test_order()
    except Exception as e:
        print(f"Error: {e}. Make sure RabbitMQ is running on localhost:5672")
