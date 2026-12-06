package pt.pastelariacrocante.config;

import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class NeonDatabaseUrlEnvironmentPostProcessorTest {

    @Test
    void convertsNeonPostgresqlUrlToJdbcProperties() {
        Map<String, Object> properties = NeonDatabaseUrlEnvironmentPostProcessor.toSpringDatasourceProperties(
                "postgresql://neondb_owner:s3cret%21@ep-example-123.eu-central-1.aws.neon.tech/neondb?sslmode=require");

        assertEquals(
                "jdbc:postgresql://ep-example-123.eu-central-1.aws.neon.tech/neondb?sslmode=require",
                properties.get("spring.datasource.url"));
        assertEquals("neondb_owner", properties.get("spring.datasource.username"));
        assertEquals("s3cret!", properties.get("spring.datasource.password"));
    }

    @Test
    void acceptsPostgresSchemeAndAddsSslWhenMissing() {
        Map<String, Object> properties = NeonDatabaseUrlEnvironmentPostProcessor.toSpringDatasourceProperties(
                "postgres://app:pass@db.example.com/pastelaria");

        assertEquals("jdbc:postgresql://db.example.com/pastelaria?sslmode=require", properties.get("spring.datasource.url"));
        assertEquals("app", properties.get("spring.datasource.username"));
        assertEquals("pass", properties.get("spring.datasource.password"));
    }

    @Test
    void rejectsInvalidUrl() {
        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> NeonDatabaseUrlEnvironmentPostProcessor.toSpringDatasourceProperties("mysql://localhost/db"));
        assertTrue(error.getMessage().contains("postgresql"));
    }
}
