package pt.pastelariacrocante.dto;

import pt.pastelariacrocante.entity.Customer;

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
        LocalDateTime updatedAt
) {
    public static CustomerResponse from(Customer customer) {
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
                customer.getUpdatedAt()
        );
    }
}
