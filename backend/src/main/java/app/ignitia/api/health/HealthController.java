package app.ignitia.api.health;

import org.springframework.dao.DataAccessException;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class HealthController {
    private final JdbcTemplate jdbc;

    HealthController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    record Health(String status) {}

    @GetMapping("/api/health")
    ResponseEntity<Health> health() {
        try {
            jdbc.queryForObject("select 1", Integer.class);
            return ResponseEntity.ok(new Health("ok"));
        } catch (DataAccessException unavailable) {
            return ResponseEntity.status(503).body(new Health("down"));
        }
    }
}
