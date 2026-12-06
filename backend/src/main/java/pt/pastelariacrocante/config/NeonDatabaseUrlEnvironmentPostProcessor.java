package pt.pastelariacrocante.config;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Accepts a Neon-style {@code DATABASE_URL}
 * ({@code postgresql://user:pass@host/db?sslmode=require}) and maps it to Spring
 * datasource properties when {@code SPRING_DATASOURCE_URL} is not already set.
 */
public class NeonDatabaseUrlEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {

    public static final String PROPERTY_SOURCE = "neonDatabaseUrl";

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        // Explicit Spring JDBC URL from the environment always wins.
        if (hasText(System.getenv("SPRING_DATASOURCE_URL"))) {
            return;
        }

        String databaseUrl = firstNonBlank(
                System.getenv("DATABASE_URL"),
                System.getenv("NEON_DATABASE_URL"),
                environment.getProperty("DATABASE_URL"),
                environment.getProperty("NEON_DATABASE_URL")
        );
        if (!hasText(databaseUrl)) {
            return;
        }

        try {
            Map<String, Object> properties = toSpringDatasourceProperties(databaseUrl);
            environment.getPropertySources().addFirst(new MapPropertySource(PROPERTY_SOURCE, properties));
        } catch (IllegalArgumentException ex) {
            throw new IllegalStateException("DATABASE_URL inválido para Neon/PostgreSQL: " + ex.getMessage(), ex);
        }
    }

    static Map<String, Object> toSpringDatasourceProperties(String rawUrl) {
        String normalized = rawUrl.trim();
        if (normalized.startsWith("postgres://")) {
            normalized = "postgresql://" + normalized.substring("postgres://".length());
        }
        if (normalized.startsWith("jdbc:postgresql://")) {
            normalized = "postgresql://" + normalized.substring("jdbc:postgresql://".length());
        }
        if (!normalized.startsWith("postgresql://")) {
            throw new IllegalArgumentException("a URL tem de começar por postgres://, postgresql:// ou jdbc:postgresql://");
        }

        URI uri = URI.create(normalized);
        if (!hasText(uri.getHost())) {
            throw new IllegalArgumentException("falta o anfitrião da base de dados");
        }

        String userInfo = uri.getUserInfo();
        String username = null;
        String password = null;
        if (hasText(userInfo)) {
            int separator = userInfo.indexOf(':');
            if (separator >= 0) {
                username = decode(userInfo.substring(0, separator));
                password = decode(userInfo.substring(separator + 1));
            } else {
                username = decode(userInfo);
            }
        }

        String path = uri.getPath() == null ? "" : uri.getPath();
        String database = path.startsWith("/") ? path.substring(1) : path;
        if (database.contains("?")) {
            database = database.substring(0, database.indexOf('?'));
        }
        if (!hasText(database)) {
            throw new IllegalArgumentException("falta o nome da base de dados no caminho da URL");
        }

        String query = uri.getRawQuery();
        StringBuilder jdbc = new StringBuilder("jdbc:postgresql://").append(uri.getHost());
        if (uri.getPort() > 0) {
            jdbc.append(':').append(uri.getPort());
        }
        jdbc.append('/').append(database);
        if (hasText(query)) {
            jdbc.append('?').append(query);
            if (!query.toLowerCase().contains("sslmode=")) {
                jdbc.append("&sslmode=require");
            }
        } else {
            jdbc.append("?sslmode=require");
        }

        Map<String, Object> properties = new LinkedHashMap<>();
        properties.put("spring.datasource.url", jdbc.toString());
        if (hasText(username)) {
            properties.put("spring.datasource.username", username);
        }
        if (password != null) {
            properties.put("spring.datasource.password", password);
        }
        return properties;
    }

    private static String firstNonBlank(String... values) {
        if (values == null) {
            return null;
        }
        for (String value : values) {
            if (hasText(value)) {
                return value;
            }
        }
        return null;
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private static String decode(String value) {
        return URLDecoder.decode(value, StandardCharsets.UTF_8);
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE + 10;
    }
}
