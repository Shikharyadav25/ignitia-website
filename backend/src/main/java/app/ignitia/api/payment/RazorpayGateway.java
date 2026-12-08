package app.ignitia.api.payment;

import app.ignitia.api.common.ApiProblem;
import com.razorpay.*;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
class RazorpayGateway implements PaymentGateway {
    private final String key;
    private final String secret;

    RazorpayGateway(@Value("${razorpay.key-id}") String key, @Value("${razorpay.key-secret}") String secret) {
        this.key = key.startsWith("rzp_test_") && !secret.isBlank() ? key : "";
        this.secret = secret;
    }

    public String keyId() { return key; }

    public Order create(long amount, String receipt) {
        try {
            var order = new RazorpayClient(key, secret).orders.create(new JSONObject()
                    .put("amount", amount).put("currency", "INR").put("receipt", receipt).put("partial_payment", false));
            return new Order(order.get("id"), ((Number) order.get("amount")).longValue(), order.get("currency"));
        } catch (Exception unavailable) {
            throw problem();
        }
    }

    public java.util.Optional<Order> findByReceipt(String receipt) {
        try {
            return new RazorpayClient(key, secret).orders.fetchAll(new JSONObject().put("receipt", receipt).put("count", 2))
                    .stream().filter(order -> receipt.equals(order.get("receipt"))).findFirst()
                    .map(order -> new Order(order.get("id"), ((Number) order.get("amount")).longValue(), order.get("currency")));
        } catch (Exception unavailable) {
            throw problem();
        }
    }

    public Payment fetch(String id) {
        if (key.isBlank()) throw problem();
        try {
            var payment = new RazorpayClient(key, secret).payments.fetch(id);
            return new Payment(payment.get("id"), payment.get("order_id"), ((Number) payment.get("amount")).longValue(),
                    payment.get("currency"), payment.get("status"));
        } catch (Exception unavailable) {
            throw problem();
        }
    }

    private ApiProblem problem() {
        return new ApiProblem(503, "PAYMENT_PROVIDER_UNAVAILABLE", "Checkout is temporarily unavailable.");
    }
}
