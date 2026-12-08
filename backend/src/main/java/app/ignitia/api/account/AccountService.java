package app.ignitia.api.account;

import app.ignitia.api.common.ApiProblem;
import jakarta.servlet.http.HttpServletRequest;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.Arrays;
import java.util.Base64;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AccountService {
    static final String COOKIE = "ignitia_session";
    static final Duration SESSION_LIFETIME = Duration.ofDays(7);
    private static final SecureRandom RANDOM = new SecureRandom();
    private final JdbcTemplate sql;

    public record Account(UUID id, String username) {}
    record Credentials(Account account, byte[] salt, byte[] hash) {}

    AccountService(JdbcTemplate sql) {
        this.sql = sql;
    }

    @Transactional
    String create(String handle, String password, HttpServletRequest request) {
        String username = handle.toLowerCase(Locale.ROOT);
        UUID id = UUID.randomUUID();
        byte[] salt = random(16);
        int inserted = sql.update("""
                insert into accounts(id,username,password_salt,password_hash) values (?,?,?,?)
                on conflict (username) do nothing
                """, id, username, salt, derive(password, salt));
        if (inserted == 0) throw new ApiProblem(409, "USERNAME_UNAVAILABLE", "Choose a different username.");
        return session(id, request);
    }

    @Transactional
    String login(String username, String password, HttpServletRequest request) {
        Optional<Credentials> result = sql.query("""
                select id,username,password_salt,password_hash from accounts where username=?
                """, (r, i) -> new Credentials(new Account(r.getObject("id", UUID.class), r.getString("username")),
                r.getBytes("password_salt"), r.getBytes("password_hash")), username.toLowerCase(Locale.ROOT))
                .stream().findFirst();
        byte[] salt = result.map(Credentials::salt).orElseGet(() -> new byte[16]);
        byte[] computed = derive(password, salt);
        if (result.isEmpty() || !MessageDigest.isEqual(computed, result.get().hash())) {
            throw new ApiProblem(401, "INVALID_CREDENTIALS", "The username or password is incorrect.");
        }
        return session(result.get().account().id(), request);
    }

    public Account require(HttpServletRequest request) {
        return current(request).orElseThrow(() ->
                new ApiProblem(401, "SIGN_IN_REQUIRED", "Sign in to continue."));
    }

    public Optional<Account> current(HttpServletRequest request) {
        return token(request).flatMap(value -> sql.query("""
                select a.id,a.username from account_sessions s join accounts a on a.id=s.account_id
                where s.token_hash=? and s.expires_at>now()
                """, (r, i) -> new Account(r.getObject(1, UUID.class), r.getString(2)), digest(value))
                .stream().findFirst());
    }

    void logout(HttpServletRequest request) {
        token(request).ifPresent(value -> sql.update("delete from account_sessions where token_hash=?", digest(value)));
    }

    private String session(UUID id, HttpServletRequest request) {
        logout(request);
        String value = Base64.getUrlEncoder().withoutPadding().encodeToString(random(32));
        sql.update("delete from account_sessions where expires_at<=now()");
        sql.update("insert into account_sessions(token_hash,account_id,expires_at) values (?,?,now()+interval '7 days')",
                digest(value), id);
        return value;
    }

    private Optional<String> token(HttpServletRequest request) {
        if (request.getCookies() == null) return Optional.empty();
        return Arrays.stream(request.getCookies()).filter(cookie -> COOKIE.equals(cookie.getName()))
                .map(jakarta.servlet.http.Cookie::getValue)
                .filter(value -> value.matches("[A-Za-z0-9_-]{43}"))
                .findFirst();
    }

    private static byte[] random(int length) {
        byte[] bytes = new byte[length];
        RANDOM.nextBytes(bytes);
        return bytes;
    }

    private static byte[] derive(String password, byte[] salt) {
        var spec = new PBEKeySpec(password.toCharArray(), salt, 600_000, 256);
        try {
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        } catch (GeneralSecurityException error) {
            throw new IllegalStateException(error);
        } finally {
            spec.clearPassword();
        }
    }

    private static byte[] digest(String token) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.US_ASCII));
        } catch (GeneralSecurityException error) {
            throw new IllegalStateException(error);
        }
    }
}
