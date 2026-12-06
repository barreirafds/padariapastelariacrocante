package pt.pastelariacrocante.util;

import pt.pastelariacrocante.entity.OrderStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;

public final class TimeUtils {

    public static final ZoneId LISBON = ZoneId.of("Europe/Lisbon");

    private TimeUtils() {
    }

    public static LocalDateTime now() {
        return LocalDateTime.now(LISBON);
    }

    public static LocalDate today() {
        return LocalDate.now(LISBON);
    }

    /**
     * An order is overdue when the pickup time plus the configured minutes is already
     * reached and the order is still open.
     */
    public static boolean isOverdue(LocalDateTime pickupAt, int overdueMinutes, OrderStatus status, LocalDateTime now) {
        if (pickupAt == null || status == null || now == null) {
            return false;
        }
        if (status == OrderStatus.DELIVERED || status == OrderStatus.CANCELLED) {
            return false;
        }
        return !now.isBefore(pickupAt.plusMinutes(overdueMinutes));
    }
}
