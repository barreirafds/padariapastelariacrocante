package pt.pastelariacrocante.security;

import org.springframework.stereotype.Component;
import pt.pastelariacrocante.config.AppProperties;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

@Component
public class LoginRateLimiter {

    private final int maxAttempts;
    private final Duration window;
    private final ConcurrentMap<String, Deque<Instant>> attempts = new ConcurrentHashMap<>();

    public LoginRateLimiter(AppProperties properties) {
        this.maxAttempts = Math.max(1, properties.getSecurity().getLoginMaxAttempts());
        this.window = Duration.ofMinutes(Math.max(1, properties.getSecurity().getLoginWindowMinutes()));
    }

    public boolean isBlocked(String ip) {
        Deque<Instant> deque = attempts.get(normalize(ip));
        if (deque == null) {
            return false;
        }
        synchronized (deque) {
            prune(deque, Instant.now());
            return deque.size() >= maxAttempts;
        }
    }

    public void recordFailure(String ip) {
        String key = normalize(ip);
        Deque<Instant> deque = attempts.computeIfAbsent(key, ignored -> new ArrayDeque<>());
        synchronized (deque) {
            Instant now = Instant.now();
            prune(deque, now);
            deque.addLast(now);
        }
    }

    public void reset(String ip) {
        attempts.remove(normalize(ip));
    }

    public void clear() {
        attempts.clear();
    }

    private void prune(Deque<Instant> deque, Instant now) {
        Instant cutoff = now.minus(window);
        while (!deque.isEmpty() && deque.peekFirst().isBefore(cutoff)) {
            deque.removeFirst();
        }
    }

    private String normalize(String ip) {
        return ip == null || ip.isBlank() ? "unknown" : ip;
    }
}
