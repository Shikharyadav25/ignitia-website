package app.ignitia.api;

import java.net.URI;
import java.util.Map;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.core.env.MapPropertySource;

@SpringBootApplication
public class IgnitiaApplication {
    public static void main(String[] args) {
        var app = new SpringApplication(IgnitiaApplication.class);
        app.addInitializers(context -> {
            String connection = context.getEnvironment().getProperty("RENDER_DATABASE_URL");
            if (connection == null || connection.isBlank()) return;
            try {
                var uri = URI.create(connection);
                String[] credentials = uri.getUserInfo().split(":", 2);
                String port = uri.getPort() == -1 ? "" : ":" + uri.getPort();
                String query = uri.getRawQuery() == null ? "" : "?" + uri.getRawQuery();
                context.getEnvironment().getPropertySources().addFirst(new MapPropertySource("render-postgres", Map.of(
                        "spring.datasource.url", "jdbc:postgresql://" + uri.getHost() + port + uri.getRawPath() + query,
                        "spring.datasource.username", credentials[0],
                        "spring.datasource.password", credentials[1])));
            } catch (RuntimeException invalid) {
                throw new IllegalStateException("Invalid Render PostgreSQL connection settings.");
            }
        });
        app.run(args);
    }
}
