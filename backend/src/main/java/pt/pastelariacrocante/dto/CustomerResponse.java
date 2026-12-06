package pt.pastelariacrocante.dto;

import pt.pastelariacrocante.entity.Customer;
import pt.pastelariacrocante.util.MoneyUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record CustomerResponse(
        Long id,
        String name,
        String phone,
        String email,
        String nif,
        String address,
        String notes,
        boolean active,
        LocalDate birthday,
        String phoneNormalized,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        long orderCount,
        BigDecimal totalOrderValue,
        BigDecimal totalPaid,
        LocalDateTime lastOrderAt
) {
    public static CustomerResponse from(Customer customer) {
        return from(customer, Stats.empty());
    }

    public static CustomerResponse from(Customer customer, Stats stats) {
        return new CustomerResponse(
                customer.getId(),
                customer.getName(),
                customer.getPhone(),
                customer.getEmail(),
                customer.getNif(),
                customer.getAddress(),
                customer.getNotes(),
                customer.isActive(),
                customer.getBirthday(),
                customer.getPhoneNormalized(),
                customer.getCreatedAt(),
                customer.getUpdatedAt(),
                stats.orderCount(),
                MoneyUtils.money(stats.totalOrderValue()),
                MoneyUtils.money(stats.totalPaid()),
                stats.lastOrderAt()
        );
    }

    public record Stats(long orderCount, BigDecimal totalOrderValue, BigDecimal totalPaid, LocalDateTime lastOrderAt) {
        public static Stats empty() {
            return new Stats(0, MoneyUtils.ZERO, MoneyUtils.ZERO, null);
        }
    }
}
