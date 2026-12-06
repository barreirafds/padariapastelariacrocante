package pt.pastelariacrocante.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.pastelariacrocante.dto.AuditLogResponse;
import pt.pastelariacrocante.dto.PageResponse;
import pt.pastelariacrocante.entity.AuditAction;
import pt.pastelariacrocante.entity.AuditLog;
import pt.pastelariacrocante.repository.AuditLogRepository;

import java.time.LocalDate;

@Service
public class AuditQueryService {

    private final AuditLogRepository auditLogRepository;

    public AuditQueryService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<AuditLogResponse> list(AuditAction action, String username, LocalDate from, LocalDate to, Pageable pageable) {
        Specification<AuditLog> specification = (root, query, cb) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            if (action != null) {
                predicates.add(cb.equal(root.get("action"), action));
            }
            if (username != null && !username.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("username")), "%" + username.trim().toLowerCase() + "%"));
            }
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), from.atStartOfDay()));
            }
            if (to != null) {
                predicates.add(cb.lessThan(root.get("createdAt"), to.plusDays(1).atStartOfDay()));
            }
            return cb.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
        };
        Page<AuditLogResponse> page = auditLogRepository.findAll(specification, pageable).map(AuditLogResponse::from);
        return PageResponse.of(page);
    }
}
