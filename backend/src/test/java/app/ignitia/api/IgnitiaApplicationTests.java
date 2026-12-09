package app.ignitia.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.anyString;

import app.ignitia.api.payment.PaymentGateway;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.UUID;
import jakarta.servlet.http.Cookie;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@SpringBootTest(properties = {
        "spring.flyway.locations=classpath:db/migration,classpath:db/demo",
        "razorpay.key-secret=checkout-test-secret",
        "razorpay.webhook-secret=webhook-test-secret"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Testcontainers
class IgnitiaApplicationTests {
    @Container
    static final PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate sql;
    @MockitoBean PaymentGateway gateway;

    private Cookie session;

    @BeforeEach
    void checkoutDisabledByDefault() throws Exception {
        when(gateway.keyId()).thenReturn("");
        session = createAccount();
    }

    @Test
    void paidDemoCanBeReservedBeforeRazorpayIsConfigured() throws Exception {
        register("no-keys-test",signup("design-sprint","unconfigured@example.invalid"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING_PAYMENT"))
                .andExpect(jsonPath("$.demo").value(true))
                .andExpect(jsonPath("$.checkoutAvailable").value(false))
                .andExpect(jsonPath("$.checkout").doesNotExist());
    }

    @Test
    void catalogueAndSchedule() throws Exception {
        mvc.perform(get("/api/editions/current")).andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Ignitia"));
        mvc.perform(get("/api/events")).andExpect(jsonPath("$.length()").value(14));
        mvc.perform(get("/api/events").param("category","TECHNICAL")).andExpect(jsonPath("$.length()").value(4));
        mvc.perform(get("/api/events").param("category","invalid")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/events/circuit-lab")).andExpect(status().isOk())
                .andExpect(jsonPath("$.feePaise").value(7900)).andExpect(jsonPath("$.demo").value(true));
        mvc.perform(get("/api/events/stagecraft-workshop")).andExpect(status().isOk())
                .andExpect(jsonPath("$.feePaise").value(12900)).andExpect(jsonPath("$.registrationOpen").value(true));
        mvc.perform(get("/api/events/missing")).andExpect(status().isNotFound());
        mvc.perform(get("/api/events/demo-1")).andExpect(jsonPath("$.registrationOpen").value(true));
        mvc.perform(get("/api/schedule")).andExpect(jsonPath("$.days[2].date").value("2030-01-01"));
        mvc.perform(get("/api/gallery")).andExpect(jsonPath("$[0].assets.length()").value(6));
    }

    @Test
    void freeBookingBelongsToTheSignedInAccount() throws Exception {
        String email = "free@example.invalid";
        String body = signup("demo-1",email);
        String response = register("free-test-key",body).andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("CONFIRMED")).andReturn().getResponse().getContentAsString();
        String token = json.readTree(response).path("token").asText();
        register("free-test-key",body).andExpect(status().isOk()).andExpect(jsonPath("$.token").value(token));
        register("free-test-key",signup("demo-1","different@example.invalid")).andExpect(status().isUnprocessableEntity());
        register("other-test-key",body).andExpect(status().isOk()).andExpect(jsonPath("$.token").value(token));
        mvc.perform(get("/api/bookings/"+token).cookie(createAccount())).andExpect(status().isNotFound());
        mvc.perform(get("/api/account/bookings").cookie(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].token").value(token));
        mvc.perform(post("/api/registrations").header("Idempotency-Key", "anonymous-test")
                .contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/bookings/"+token).cookie(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.email").doesNotExist())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
        register("closed-test-key",signup("demo-7","closed@example.invalid")).andExpect(status().isConflict());
    }

    @Test
    void paidBookingOnlyConfirmsAfterMatchingCapturedPayment() throws Exception {
        when(gateway.keyId()).thenReturn("rzp_test_fixture");
        when(gateway.create(eq(4900L),anyString())).thenReturn(new PaymentGateway.Order("order_test",4900,"INR"));
        when(gateway.fetch("pay_test")).thenReturn(new PaymentGateway.Payment("pay_test","order_test",4900,"INR","authorized"));
        var response = register("paid-test-key",signup("design-sprint","paid@example.invalid")).andExpect(status().isCreated())
                .andExpect(jsonPath("$.checkout.amountPaise").value(4900)).andReturn().getResponse().getContentAsString();
        String token = json.readTree(response).path("token").asText();
        assertEquals("Demo attendee", sql.queryForObject(
                "select full_name from registrations where token=?",String.class,token));
        String verify = json.createObjectNode().put("token",token).put("orderId","order_test").put("paymentId","pay_test")
                .put("signature",sign("order_test|pay_test","checkout-test-secret")).toString();
        mvc.perform(post("/api/checkout/verify").cookie(session).contentType(MediaType.APPLICATION_JSON).content(verify))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PENDING_PAYMENT"));
        String webhook = """
                {"event":"payment.captured","payload":{"payment":{"entity":{
                  "id":"pay_test","order_id":"order_test","amount":4900,"currency":"INR","status":"captured"
                }}}}
                """;
        mvc.perform(post("/api/webhooks/razorpay").header("X-Razorpay-Event-Id","event-test")
                .header("X-Razorpay-Signature","0".repeat(64)).content(webhook)).andExpect(status().isBadRequest());
        for (int i=0;i<2;i++) {
            mvc.perform(post("/api/webhooks/razorpay").header("X-Razorpay-Event-Id","event-test")
                    .header("X-Razorpay-Signature",sign(webhook,"webhook-test-secret")).content(webhook))
                    .andExpect(status().isNoContent());
        }
        var booking = mvc.perform(get("/api/bookings/"+token).cookie(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED")).andReturn().getResponse().getContentAsString();
        assertEquals(9,json.readTree(booking).path("confirmationRef").asText().length());
    }

    private org.springframework.test.web.servlet.ResultActions register(String key, String body) throws Exception {
        return mvc.perform(post("/api/registrations").cookie(session).header("Idempotency-Key",key)
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private Cookie createAccount() throws Exception {
        String credentials = json.createObjectNode().put("username", UUID.randomUUID().toString().replace("-", ""))
                .put("password", "test-only-password").toString();
        String setCookie = mvc.perform(post("/api/account/signup").contentType(MediaType.APPLICATION_JSON)
                .content(credentials)).andExpect(status().isCreated()).andReturn().getResponse().getHeader("Set-Cookie");
        String[] cookie = setCookie.split(";", 2)[0].split("=", 2);
        return new Cookie(cookie[0], cookie[1]);
    }

    private String signup(String slug, String email) {
        return json.createObjectNode().put("eventSlug",slug).put("email",email).put("fullName","Demo Attendee")
                .put("phone","9876543210").put("college","Demo College").put("studyYear",2).put("amountPaise",1).toString();
    }

    private String sign(String body, String secret) throws Exception {
        var mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8),"HmacSHA256"));
        return HexFormat.of().formatHex(mac.doFinal(body.getBytes(StandardCharsets.UTF_8)));
    }

    @Test
    void healthChecksDatabase(@Autowired MockMvc mvc) throws Exception {
        mvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));
    }

    @Test
    void contextLoads() {
        // Spring initializes the datasource, Flyway and JPA before this test runs.
    }
}
