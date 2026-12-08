package app.ignitia.api.payment;

public interface PaymentGateway {
    record Order(String id, long amount, String currency) {}
    record Payment(String id, String orderId, long amount, String currency, String status) {}

    String keyId();
    Order create(long amount, String receipt);
    java.util.Optional<Order> findByReceipt(String receipt);
    Payment fetch(String paymentId);
}
