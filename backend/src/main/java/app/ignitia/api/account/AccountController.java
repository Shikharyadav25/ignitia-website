package app.ignitia.api.account;

import app.ignitia.api.common.ApiProblem;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/account")
class AccountController {
    record Credentials(@NotBlank @Pattern(regexp = "[a-zA-Z0-9_-]{3,32}") String username,
                       @NotBlank @Size(min = 12, max = 128) String password) {}
    record AccountView(String username) {}
    record Attempts(long window, int count) {}
    private final AccountService accounts;
    private final Map<String, Attempts> attemptsByIp = new LinkedHashMap<>();

    AccountController(AccountService accounts) {
        this.accounts = accounts;
    }

    @GetMapping
    ResponseEntity<AccountView> current(HttpServletRequest request) {
        var account = accounts.require(request);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new AccountView(account.username()));
    }

    @PostMapping(path = "/signup", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<Void> create(@Valid @RequestBody Credentials input, HttpServletRequest request) {
        limit(request.getRemoteAddr());
        return session(201, accounts.create(input.username(), input.password(), request), request, AccountService.SESSION_LIFETIME);
    }

    @PostMapping(path = "/login", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<Void> login(@Valid @RequestBody Credentials input, HttpServletRequest request) {
        limit(request.getRemoteAddr());
        return session(204, accounts.login(input.username(), input.password(), request), request, AccountService.SESSION_LIFETIME);
    }

    @PostMapping(value = "/logout", headers = "X-Ignitia-Request=1")
    ResponseEntity<Void> logout(HttpServletRequest request) {
        accounts.logout(request);
        return session(204, "", request, Duration.ZERO);
    }

    private ResponseEntity<Void> session(int status, String value, HttpServletRequest request, Duration age) {
        var cookie = ResponseCookie.from(AccountService.COOKIE, value)
                .httpOnly(true).secure(request.isSecure()).sameSite("Lax").path("/")
                .maxAge(age).build();
        return ResponseEntity.status(status).cacheControl(CacheControl.noStore())
                .header(HttpHeaders.SET_COOKIE, cookie.toString()).build();
    }

    private synchronized void limit(String ip) {
        long minute = Instant.now().getEpochSecond() / 60;
        var previous = attemptsByIp.get(ip);
        int count = previous != null && previous.window() == minute ? previous.count() : 0;
        if (count >= 10) throw new ApiProblem(429, "RATE_LIMITED", "Try again in a minute.");
        if (!attemptsByIp.containsKey(ip) && attemptsByIp.size() >= 4096) {
            attemptsByIp.remove(attemptsByIp.keySet().iterator().next());
        }
        attemptsByIp.put(ip, new Attempts(minute, count + 1));
    }
}
