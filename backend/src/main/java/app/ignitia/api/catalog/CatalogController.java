package app.ignitia.api.catalog;

import app.ignitia.api.common.ApiProblem;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.*;
import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
class CatalogController {
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final Set<String> CATEGORIES = Set.of("TECHNICAL", "CULTURAL", "LITERARY", "SPORTS", "WORKSHOP");
    private static final String CURRENT = " from events e join editions d on d.id=e.edition_id where d.is_current and d.is_published";
    private final JdbcTemplate sql;

    CatalogController(JdbcTemplate sql) { this.sql = sql; }

    record Edition(String slug, String name, String tagline, Instant startsAt, Instant endsAt, String venueName) {}
    record Event(String slug, String title, String category, String summary, String venue, Instant startsAt,
                 Instant endsAt, long feePaise, String registrationStatus, boolean registrationOpen, boolean featured, boolean demo,
                 String description, List<String> rules, String contactNote) {}
    record ScheduleItem(String eventSlug, String title, String venue, Instant startsAt, Instant endsAt, String category, boolean demo) {}
    record Day(LocalDate date, List<ScheduleItem> items) {}
    record Schedule(List<Day> days, List<String> venues) {}
    record Asset(long id, String src, String thumbSrc, String alt, String caption, int width, int height) {}
    record Album(String slug, String name, Integer year, List<Asset> assets) {}

    @GetMapping("/editions/current")
    ResponseEntity<Edition> edition() {
        var rows = sql.query("select * from editions where is_current and is_published", (r, i) ->
                new Edition(r.getString("slug"), r.getString("name"), r.getString("tagline"), time(r, "starts_at"),
                        time(r, "ends_at"), r.getString("venue_name")));
        return cached(rows.stream().findFirst().orElseThrow(CatalogController::missing));
    }

    @GetMapping("/events")
    ResponseEntity<List<Event>> events(@RequestParam(required = false) String category) {
        if (category != null && !CATEGORIES.contains(category)) {
            throw new ApiProblem(400, "VALIDATION_FAILED", "Unknown event category.");
        }
        return cached(sql.query("select e.*" + CURRENT + (category == null ? "" : " and e.category=?")
                + " order by e.starts_at nulls last, e.title", this::event, category == null ? new Object[]{} : new Object[]{category}));
    }

    @GetMapping("/events/{slug}")
    ResponseEntity<Event> detail(@PathVariable String slug) {
        return cached(sql.query("select e.*" + CURRENT + " and e.slug=?", this::event, slug)
                .stream().findFirst().orElseThrow(CatalogController::missing));
    }

    @GetMapping("/schedule")
    ResponseEntity<Schedule> schedule() {
        var events = events(null).getBody();
        var groups = events.stream().filter(e -> e.startsAt() != null).collect(Collectors.groupingBy(
                e -> e.startsAt().atZone(IST).toLocalDate(), TreeMap::new,
                Collectors.mapping(e -> new ScheduleItem(e.slug(), e.title(), e.venue(), e.startsAt(), e.endsAt(), e.category(), e.demo()), Collectors.toList())));
        return cached(new Schedule(groups.entrySet().stream().map(e -> new Day(e.getKey(), e.getValue())).toList(),
                events.stream().map(Event::venue).filter(Objects::nonNull).distinct().sorted().toList()));
    }

    @GetMapping("/gallery")
    ResponseEntity<List<Album>> gallery() {
        return cached(sql.query("""
                select id,slug,name,extract(year from starts_at at time zone 'Asia/Kolkata')::int as year
                from editions where not is_current and is_published order by starts_at desc nulls last
                """, (r, i) -> new Album(r.getString("slug"), r.getString("name"), r.getObject("year", Integer.class),
                sql.query("select * from gallery_assets where edition_id=? order by display_order,id", (a, j) ->
                        new Asset(a.getLong("id"), a.getString("src"), a.getString("thumb_src"), a.getString("alt"),
                                a.getString("caption"), a.getInt("width"), a.getInt("height")), r.getLong("id")))));
    }

    private Event event(ResultSet r, int index) throws SQLException {
        String status = r.getString("registration_status");
        return new Event(r.getString("slug"), r.getString("title"), r.getString("category"), r.getString("summary"),
                r.getString("venue"), time(r, "starts_at"), time(r, "ends_at"), r.getLong("fee_paise"), status,
                status.equals("OPEN"), r.getBoolean("featured"), r.getBoolean("is_demo"), r.getString("description"),
                List.of((String[]) r.getArray("rules").getArray()), r.getString("contact_note"));
    }

    private static Instant time(ResultSet r, String column) throws SQLException {
        var date = r.getObject(column, OffsetDateTime.class);
        return date == null ? null : date.toInstant();
    }

    private static ApiProblem missing() { return new ApiProblem(404, "NOT_FOUND", "No matching programme entry."); }

    private static <T> ResponseEntity<T> cached(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(60, TimeUnit.SECONDS).cachePublic()).body(body);
    }
}
