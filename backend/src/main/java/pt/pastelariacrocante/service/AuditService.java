package pt.pastelariacrocante.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.pastelariacrocante.entity.AuditAction;
import pt.pastelariacrocante.entity.AuditLog;
import pt.pastelariacrocante.repository.AuditLogRepository;
import pt.pastelariacrocante.security.UserPrincipal;
import pt.pastelariacrocante.util.TextUtils;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void record(AuditAction action, String entityType, String entityId, String details, String ip, UserPrincipal actor) {
        AuditLog log = new AuditLog();
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setDetails(TextUtils.truncate(details, 2000));
        log.setIpAddress(ip);
        if (actor != null) {
            log.setUserId(actor.getId());
            log.setUsername(actor.getUsername());
        }
        auditLogRepository.save(log);
    }
}
