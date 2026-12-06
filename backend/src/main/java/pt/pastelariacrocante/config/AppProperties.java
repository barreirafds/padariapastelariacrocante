package pt.pastelariacrocante.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.ArrayList;
import java.util.List;

@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private final Admin admin = new Admin();
    private final Security security = new Security();
    private final Cors cors = new Cors();

    public Admin getAdmin() {
        return admin;
    }

    public Security getSecurity() {
        return security;
    }

    public Cors getCors() {
        return cors;
    }

    public static class Admin {
        private String username = "";
        private String password = "";
        private String name = "";
        private String email = "";

        public String getUsername() {
            return username;
        }

        public void setUsername(String username) {
            this.username = username;
        }

        public String getPassword() {
            return password;
        }

        public void setPassword(String password) {
            this.password = password;
        }

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }
    }

    public static class Security {
        private int loginMaxAttempts = 5;
        private int loginWindowMinutes = 15;

        public int getLoginMaxAttempts() {
            return loginMaxAttempts;
        }

        public void setLoginMaxAttempts(int loginMaxAttempts) {
            this.loginMaxAttempts = loginMaxAttempts;
        }

        public int getLoginWindowMinutes() {
            return loginWindowMinutes;
        }

        public void setLoginWindowMinutes(int loginWindowMinutes) {
            this.loginWindowMinutes = loginWindowMinutes;
        }
    }

    public static class Cors {
        private List<String> allowedOrigins = new ArrayList<>(List.of(
                "http://localhost:5173",
                "http://127.0.0.1:5173"
        ));

        public List<String> getAllowedOrigins() {
            return allowedOrigins;
        }

        public void setAllowedOrigins(List<String> allowedOrigins) {
            this.allowedOrigins = new ArrayList<>();
            if (allowedOrigins == null) {
                return;
            }
            for (String origin : allowedOrigins) {
                if (origin == null || origin.isBlank()) {
                    continue;
                }
                for (String part : origin.split(",")) {
                    String trimmed = part.trim();
                    if (!trimmed.isEmpty() && !this.allowedOrigins.contains(trimmed)) {
                        this.allowedOrigins.add(trimmed);
                    }
                }
            }
        }
    }
}
