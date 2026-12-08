package app.ignitia.api.registration;

import app.ignitia.api.common.ApiProblem;
import app.ignitia.api.payment.PaymentGateway;
import app.ignitia.api.payment.PaymentGateway.Payment;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.constraints.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import org.springframework.jdbc.core.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

@Service
class BookingService {
    record Signup(@NotBlank @Pattern(regexp="[a-z0-9-]{1,100}") String eventSlug,
                  @NotBlank @Size(min=2,max=80) String fullName,
                  @NotBlank @Email @Size(max=254) String email,
                  @NotBlank @Pattern(regexp="[+0-9 ]{10,24}") String phone,
                  @NotBlank @Size(min=2,max=120) String college,
                  @NotNull @Min(1) @Max(4) Integer studyYear,
                  @Pattern(regexp="[a-zA-Z0-9]{3,20}") String rollNo) {}
    record Booking(UUID id, UUID owner, String token, String hash, long amount, String status, String ref, String event, String edition, boolean demo) {}
    record Checkout(String keyId, String orderId, long amountPaise, String currency, String merchantName, String description) {}
    record View(String token, String status, boolean requiresPayment, long amountPaise, String currency,
                String confirmationRef, String eventTitle, boolean demo, boolean checkoutAvailable, Checkout checkout) {}
    record Created(Booking booking, boolean created) {}
    record Attempt(long id, UUID booking, String order, String status, String payment) {}
    record Event(long id, long fee, String status, boolean demo) {}

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String REF_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
    private static final String BOOKING = """
            select r.*,e.title,e.is_demo,d.name from registrations r join events e on r.event_id=e.id
              join editions d on e.edition_id=d.id where
            """;
    private static final RowMapper<Booking> BOOKING_ROW = (r,i) -> new Booking(r.getObject("id", UUID.class), r.getObject("account_id", UUID.class),
            r.getString("token"), r.getString("request_hash"), r.getLong("expected_amount_paise"), r.getString("status"),
            r.getString("confirmation_ref"), r.getString("title"), r.getString("name"), r.getBoolean("is_demo"));
    private static final RowMapper<Attempt> ATTEMPT_ROW = (r,i) -> new Attempt(r.getLong("id"),
            r.getObject("registration_id", UUID.class), r.getString("razorpay_order_id"), r.getString("status"),
            r.getString("razorpay_payment_id"));

    private final JdbcTemplate sql;
    private final TransactionTemplate tx;
    private final PaymentGateway gateway;
    private final ObjectMapper json;

    BookingService(JdbcTemplate sql, TransactionTemplate tx, PaymentGateway gateway, ObjectMapper json) {
        this.sql = sql;
        this.tx = tx;
        this.gateway = gateway;
        this.json = json;
    }

    Created register(UUID owner, String key, Signup input) {
        if (key == null || !key.matches("[A-Za-z0-9_-]{8,100}")) throw invalid("A valid Idempotency-Key is required.");
        String phone = input.phone().replace(" ", "");
        if (!phone.matches("(?:\\+91|91|0)?[6-9][0-9]{9}")) throw invalid("Enter a valid Indian mobile number.");
        var data = new Signup(input.eventSlug(), input.fullName().strip(), input.email().strip().toLowerCase(Locale.ROOT),
                phone.substring(phone.length()-10), input.college().strip(), input.studyYear(), input.rollNo());
        if (data.fullName().length()<2 || data.college().length()<2) throw invalid("Enter your full name and college.");
        String hash = hash(data);

        return tx.execute(transaction -> {
            var previous = lookup("r.idempotency_key=?", key);
            if (previous.isPresent()) return replay(previous.get(), owner, hash);
            var event = sql.query("""
                    select e.id,e.fee_paise,e.registration_status,e.is_demo from events e join editions d on d.id=e.edition_id
                    where d.is_current and d.is_published and e.slug=? for share of e
                    """, (r,i) -> new Event(r.getLong(1),r.getLong(2),r.getString(3),r.getBoolean(4)), data.eventSlug())
                    .stream().findFirst().orElseThrow(BookingService::missing);
            var existing = sql.query(BOOKING + "r.account_id=? and r.event_id=?", BOOKING_ROW, owner, event.id());
            if (!existing.isEmpty()) return new Created(existing.getFirst(), false);
            if (!event.status().equals("OPEN")) throw new ApiProblem(409,"REGISTRATION_CLOSED","Registration is closed.");
            UUID id = UUID.randomUUID();
            byte[] random = new byte[32];
            RANDOM.nextBytes(random);
            String token = Base64.getUrlEncoder().withoutPadding().encodeToString(random);
            // Public demo bookings use synthetic records, even if a client submits personal details.
            Signup participant = event.demo()
                    ? new Signup(data.eventSlug(), "Demo attendee", "demo-" + id + "@example.invalid",
                            "9999999999", "Demo college", 2, null)
                    : data;
            int inserted = sql.update("""
                    insert into registrations(id,account_id,event_id,token,idempotency_key,request_hash,full_name,email,phone,college,
                    study_year,roll_no,expected_amount_paise) values (?,?,?,?,?,?,?,?,?,?,?,?,?) on conflict do nothing
                    """, id,owner,event.id(),token,key,hash,participant.fullName(),participant.email(),participant.phone(),participant.college(),
                    participant.studyYear(),participant.rollNo(),event.fee());
            if (inserted == 0) {
                var retry = lookup("r.idempotency_key=?", key);
                if (retry.isPresent()) return replay(retry.get(), owner, hash);
                var duplicate = sql.query(BOOKING + "r.account_id=? and r.event_id=?", BOOKING_ROW, owner, event.id());
                if (!duplicate.isEmpty()) return new Created(duplicate.getFirst(), false);
                throw new ApiProblem(409,"ALREADY_REGISTERED","A registration already exists. Use your original booking link.");
            }
            if (event.fee() == 0) markConfirmed(id);
            return new Created(lookup("r.id=?",id).orElseThrow(), true);
        });
    }

    Booking byToken(String token) {
        if (!token.matches("[A-Za-z0-9_-]{43}")) throw missing();
        return lookup("r.token=?",token).orElseThrow(BookingService::missing);
    }

    Booking ownedBooking(String token, UUID owner) {
        var booking = byToken(token);
        if (booking.owner() != null && !booking.owner().equals(owner)) throw missing();
        return booking;
    }

    List<View> accountBookings(UUID owner) {
        return sql.query(BOOKING + "r.account_id=? order by r.created_at desc", BOOKING_ROW, owner)
                .stream().map(booking -> view(booking, null)).toList();
    }

    View checkout(Booking booking) {
        if (booking.status().equals("CONFIRMED") || gateway.keyId().isBlank()) return view(booking, null);
        Optional<Attempt> existing = active(booking.id());
        if (existing.isPresent() && existing.get().order() != null) {
            return view(byToken(booking.token()), existing.get().order());
        }
        var reservation = existing.isPresent() ? List.<Long>of() : sql.query("""
                insert into payment_attempts(registration_id,status,amount_paise)
                values (?,'CREATING',?) on conflict do nothing returning id
                """, (r,i) -> r.getLong(1), booking.id(),booking.amount());
        var attempt = active(booking.id());
        if (attempt.isEmpty()) return view(byToken(booking.token()),null);
        if (attempt.get().order() != null) return view(byToken(booking.token()),attempt.get().order());
        long id = attempt.get().id();
        String receipt = "ign_" + booking.id().toString().replace("-", "");
        try {
            var order = reservation.isEmpty() ? gateway.findByReceipt(receipt) : Optional.<PaymentGateway.Order>empty();
            if (order.isEmpty()) order = Optional.of(gateway.create(booking.amount(), receipt));
            var resolved = order.orElseThrow();
            if (resolved.amount()!=booking.amount() || !"INR".equals(resolved.currency())) throw mismatch();
            sql.update("""
                    update payment_attempts set razorpay_order_id=?,status='CREATED',updated_at=now()
                    where id=? and status='CREATING'
                    """,resolved.id(),id);
            return view(byToken(booking.token()),active(booking.id()).map(Attempt::order).orElse(null));
        } catch (ApiProblem failure) {
            // The same receipt can safely be looked up again if the gateway response was lost.
            return view(byToken(booking.token()),null);
        }
    }

    View view(Booking booking, String order) {
        var config = order == null || booking.status().equals("CONFIRMED") ? null :
                new Checkout(gateway.keyId(),order,booking.amount(),"INR",booking.edition(),booking.event());
        return new View(booking.token(),booking.status(),booking.amount()>0,booking.amount(),
                "INR",booking.ref(),booking.event(),booking.demo(),!gateway.keyId().isBlank(),config);
    }

    void verify(Booking booking, String order, String paymentId) {
        var attempt = byOrder(order);
        if (!attempt.booking().equals(booking.id())) throw mismatch();
        var payment = gateway.fetch(paymentId);
        if (!paymentId.equals(payment.id()) || !order.equals(payment.orderId())) throw mismatch();
        if (!"captured".equals(payment.status())) return;
        confirm(payment, null);
    }

    void confirm(Payment payment, String webhookId) {
        if (!"captured".equals(payment.status())) return;
        tx.executeWithoutResult(transaction -> {
            if (webhookId != null && sql.update("insert into processed_webhooks(event_id) values (?) on conflict do nothing",webhookId)==0) return;
            var attempt = byOrder(payment.orderId());
            var booking = lookup("r.id=? for update of r", attempt.booking()).orElseThrow();
            attempt = byOrder(payment.orderId());
            if (!"INR".equals(payment.currency()) || booking.amount()!=payment.amount()) throw mismatch();
            if (payment.id().equals(attempt.payment())) return;
            if (attempt.payment() != null) throw mismatch();
            boolean duplicate = booking.status().equals("CONFIRMED");
            sql.update("update payment_attempts set status=?,razorpay_payment_id=?,updated_at=now() where id=?",
                    duplicate ? "DUPLICATE_PAID" : "PAID",payment.id(),attempt.id());
            if (!duplicate) markConfirmed(booking.id());
        });
    }

    private void markConfirmed(UUID id) {
        for (int i=0;i<5;i++) {
            var reference = new StringBuilder("IGN");
            for (int j=0;j<6;j++) reference.append(REF_CHARS.charAt(RANDOM.nextInt(REF_CHARS.length())));
            var ref = reference.toString();
            sql.queryForList("select pg_advisory_xact_lock(hashtext(?))",ref);
            int updated = sql.update("""
                    update registrations set status='CONFIRMED',confirmation_ref=?,confirmed_at=now()
                    where id=? and not exists(select 1 from registrations where confirmation_ref=?)
                    """,ref,id,ref);
            if (updated==1) return;
        }
        throw new ApiProblem(503,"REFERENCE_UNAVAILABLE","Could not assign a booking reference. Try again.");
    }

    private Attempt byOrder(String order) {
        return sql.query("select * from payment_attempts where razorpay_order_id=?",ATTEMPT_ROW,order)
                .stream().findFirst().orElseThrow(() -> new ApiProblem(404,"ORDER_MISMATCH","No matching payment order."));
    }

    private Optional<Attempt> active(UUID id) {
        return sql.query("select * from payment_attempts where registration_id=? and status in ('CREATING','CREATED')",
                ATTEMPT_ROW,id).stream().findFirst();
    }

    private Optional<Booking> lookup(String predicate, Object value) {
        return sql.query(BOOKING + predicate,BOOKING_ROW,value).stream().findFirst();
    }

    private Created replay(Booking booking, UUID owner, String hash) {
        if (!owner.equals(booking.owner())) throw new ApiProblem(409,"IDEMPOTENCY_KEY_USED","Start a new booking request.");
        if (!hash.equals(booking.hash())) throw new ApiProblem(422,"IDEMPOTENCY_KEY_REUSED","This request key belongs to a different registration.");
        return new Created(booking,false);
    }

    private String hash(Signup signup) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(json.writeValueAsString(signup).getBytes(StandardCharsets.UTF_8)));
        } catch (Exception error) {
            throw new IllegalStateException(error);
        }
    }

    private static ApiProblem mismatch() { return new ApiProblem(400,"PAYMENT_MISMATCH","The payment does not match this booking."); }
    private static ApiProblem invalid(String detail) { return new ApiProblem(400,"VALIDATION_FAILED",detail); }
    private static ApiProblem missing() { return new ApiProblem(404,"NOT_FOUND","The requested event or booking is unavailable."); }
}
