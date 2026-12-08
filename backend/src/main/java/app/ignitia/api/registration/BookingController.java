package app.ignitia.api.registration;

import app.ignitia.api.common.ApiProblem;
import app.ignitia.api.account.AccountService;
import app.ignitia.api.payment.PaymentGateway.Payment;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.*;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
class BookingController {
    record Retry(@NotBlank String token) {}
    record Verify(@NotBlank String token, @NotBlank @Pattern(regexp="order_[A-Za-z0-9]+") String orderId,
                  @NotBlank @Pattern(regexp="pay_[A-Za-z0-9]+") String paymentId,
                  @NotBlank String signature) {}
    record Window(long minute, int calls) {}
    private final Map<String, Window> windows = new LinkedHashMap<>();
    private final BookingService bookings;
    private final AccountService accounts;
    private final ObjectMapper json;
    private final String checkoutSecret;
    private final String webhookSecret;

    BookingController(BookingService bookings, AccountService accounts, ObjectMapper json, @Value("${razorpay.key-secret}") String checkoutSecret,
                      @Value("${razorpay.webhook-secret}") String webhookSecret) {
        this.bookings=bookings;
        this.accounts=accounts;
        this.json=json;
        this.checkoutSecret=checkoutSecret;
        this.webhookSecret=webhookSecret;
    }

    @PostMapping("/registrations")
    ResponseEntity<BookingService.View> register(@RequestHeader(name="Idempotency-Key",required=false) String key,
                                                @Valid @RequestBody BookingService.Signup signup, HttpServletRequest request) {
        limit(request.getRemoteAddr());
        var result = bookings.register(accounts.require(request).id(),key,signup);
        return privateResponse(result.created() ? 201 : 200,bookings.checkout(result.booking()));
    }

    @GetMapping("/bookings/{token}")
    ResponseEntity<BookingService.View> booking(@PathVariable String token, HttpServletRequest request) {
        return privateResponse(200,bookings.view(bookingForRequest(token, request),null));
    }

    @GetMapping("/account/bookings")
    ResponseEntity<List<BookingService.View>> myBookings(HttpServletRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(bookings.accountBookings(accounts.require(request).id()));
    }

    private BookingService.Booking bookingForRequest(String token, HttpServletRequest request) {
        var booking = bookings.byToken(token);
        if (booking.owner() == null) return booking;
        return bookings.ownedBooking(token, accounts.require(request).id());
    }

    @PostMapping("/checkout/retry")
    ResponseEntity<BookingService.View> retry(@Valid @RequestBody Retry body, HttpServletRequest request) {
        limit(request.getRemoteAddr());
        return privateResponse(200,bookings.checkout(bookingForRequest(body.token(), request)));
    }

    @PostMapping("/checkout/verify")
    ResponseEntity<BookingService.View> verify(@Valid @RequestBody Verify body, HttpServletRequest request) {
        limit(request.getRemoteAddr());
        var booking = bookingForRequest(body.token(), request);
        authenticate((body.orderId()+"|"+body.paymentId()).getBytes(StandardCharsets.UTF_8),body.signature(),checkoutSecret);
        bookings.verify(booking,body.orderId(),body.paymentId());
        return privateResponse(200,bookings.view(bookings.byToken(body.token()),null));
    }

    @PostMapping("/webhooks/razorpay")
    ResponseEntity<Void> webhook(@RequestBody byte[] raw, @RequestHeader("X-Razorpay-Signature") String signature,
                                @RequestHeader("X-Razorpay-Event-Id") String eventId) throws java.io.IOException {
        authenticate(raw,signature,webhookSecret);
        var root = json.readTree(raw);
        if (root.path("event").asText().equals("payment.captured")) {
            var p = root.path("payload").path("payment").path("entity");
            bookings.confirm(new Payment(p.path("id").asText(),p.path("order_id").asText(),
                    p.path("amount").asLong(),p.path("currency").asText(),p.path("status").asText()),eventId);
        }
        return ResponseEntity.noContent().build();
    }

    private void authenticate(byte[] data, String supplied, String secret) {
        if (secret.isBlank() || !supplied.matches("[a-fA-F0-9]{64}")) throw badSignature();
        try {
            var mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8),"HmacSHA256"));
            if (!MessageDigest.isEqual(mac.doFinal(data), HexFormat.of().parseHex(supplied))) throw badSignature();
        } catch (java.security.GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private synchronized void limit(String ip) {
        long minute = Instant.now().getEpochSecond()/60;
        var previous = windows.get(ip);
        if (previous == null || previous.minute()!=minute) {
            if (windows.size()>=4096) windows.remove(windows.keySet().iterator().next());
            windows.put(ip,new Window(minute,1));
            return;
        }
        if (previous.calls()>=10) throw new ApiProblem(429,"RATE_LIMITED","Try again in a minute.");
        windows.put(ip,new Window(minute,previous.calls()+1));
    }

    private ApiProblem badSignature() { return new ApiProblem(400,"INVALID_SIGNATURE","Invalid payment signature."); }

    private ResponseEntity<BookingService.View> privateResponse(int status, BookingService.View view) {
        return ResponseEntity.status(status).cacheControl(CacheControl.noStore()).body(view);
    }
}
