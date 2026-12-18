package pt.pastelariacrocante.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.pastelariacrocante.dto.CustomerRequest;
import pt.pastelariacrocante.dto.CustomerResponse;
import pt.pastelariacrocante.dto.MarketingConsentRequest;
import pt.pastelariacrocante.dto.MarketingConsentResponse;
import pt.pastelariacrocante.dto.PageResponse;
import pt.pastelariacrocante.entity.AuditAction;
import pt.pastelariacrocante.entity.Customer;
import pt.pastelariacrocante.entity.MarketingConsent;
import pt.pastelariacrocante.entity.Order;
import pt.pastelariacrocante.entity.OrderStatus;
import pt.pastelariacrocante.exception.BusinessException;
import pt.pastelariacrocante.exception.NotFoundException;
import pt.pastelariacrocante.repository.CustomerRepository;
import pt.pastelariacrocante.repository.MarketingConsentRepository;
import pt.pastelariacrocante.repository.OrderRepository;
import pt.pastelariacrocante.security.UserPrincipal;
import pt.pastelariacrocante.util.MoneyUtils;
import pt.pastelariacrocante.util.PhoneUtils;
import pt.pastelariacrocante.util.TextUtils;
import pt.pastelariacrocante.util.TimeUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class CustomerService {

    static final String ANONYMIZED_NAME = "Cliente anonimizado";
    private static final String ANONYMIZED_NOTES = "Dados pessoais removidos a pedido.";
    private static final String MARKETING_NOTE_PREFIX = "Consentimento de marketing:";
    private static final Set<OrderStatus> OPEN_ORDERS = EnumSet.of(
            OrderStatus.PENDING, OrderStatus.IN_PREPARATION, OrderStatus.READY);

    private final CustomerRepository customerRepository;
    private final MarketingConsentRepository consentRepository;
    private final OrderRepository orderRepository;
    private final AuditService auditService;

    public CustomerService(CustomerRepository customerRepository,
                           MarketingConsentRepository consentRepository,
                           OrderRepository orderRepository,
                           AuditService auditService) {
        this.customerRepository = customerRepository;
        this.consentRepository = consentRepository;
        this.orderRepository = orderRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public PageResponse<CustomerResponse> list(String query, Boolean active, Pageable pageable) {
        Specification<Customer> specification = (root, cq, cb) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            if (query != null && !query.isBlank()) {
                String like = "%" + query.trim().toLowerCase() + "%";
                var matches = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
                matches.add(cb.like(cb.lower(root.get("name")), like));
                matches.add(cb.like(cb.lower(root.get("phone")), like));
                matches.add(cb.like(cb.lower(root.get("email")), like));
                matches.add(cb.like(cb.lower(root.get("nif")), like));
                String digits = query.replaceAll("\\D", "");
                if (!digits.isEmpty()) {
                    matches.add(cb.like(root.get("phoneNormalized"), "%" + digits + "%"));
                }
                predicates.add(cb.or(matches.toArray(jakarta.persistence.criteria.Predicate[]::new)));
            }
            if (active != null) {
                predicates.add(cb.equal(root.get("active"), active));
            }
            return cb.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
        };
        Page<Customer> customers = customerRepository.findAll(specification, pageable);
        Map<Long, CustomerResponse.Stats> stats = statsFor(customers.getContent());
        Page<CustomerResponse> page = customers.map(customer ->
                CustomerResponse.from(customer, stats.getOrDefault(customer.getId(), CustomerResponse.Stats.empty())));
        return PageResponse.of(page);
    }

    @Transactional(readOnly = true)
    public CustomerResponse get(Long id) {
        Customer customer = find(id);
        Map<Long, CustomerResponse.Stats> stats = statsFor(List.of(customer));
        return CustomerResponse.from(customer, stats.getOrDefault(id, CustomerResponse.Stats.empty()));
    }

    @Transactional
    public CustomerResponse create(CustomerRequest request, UserPrincipal actor, String ip) {
        Customer customer = new Customer();
        apply(customer, request);
        Customer saved = customerRepository.save(customer);
        auditService.record(AuditAction.CUSTOMER_CREATED, "Customer", String.valueOf(saved.getId()),
                "Criado " + saved.getName(), ip, actor);
        return CustomerResponse.from(saved);
    }

    @Transactional
    public CustomerResponse update(Long id, CustomerRequest request, UserPrincipal actor, String ip) {
        Customer customer = find(id);
        apply(customer, request);
        auditService.record(AuditAction.CUSTOMER_UPDATED, "Customer", String.valueOf(customer.getId()),
                "Atualizado " + customer.getName(), ip, actor);
        return CustomerResponse.from(customer);
    }

    @Transactional
    public CustomerResponse setActive(Long id, boolean active, UserPrincipal actor, String ip) {
        Customer customer = find(id);
        customer.setActive(active);
        auditService.record(active ? AuditAction.CUSTOMER_UPDATED : AuditAction.CUSTOMER_DEACTIVATED,
                "Customer", String.valueOf(customer.getId()),
                (active ? "Ativado " : "Desativado ") + customer.getName(), ip, actor);
        return CustomerResponse.from(customer);
    }

    @Transactional(readOnly = true)
    public List<MarketingConsentResponse> listConsents(Long customerId) {
        find(customerId);
        return consentRepository.findByCustomer_IdOrderByConsentDateDescIdDesc(customerId).stream()
                .map(MarketingConsentResponse::from)
                .toList();
    }

    @Transactional
    public MarketingConsentResponse recordConsent(Long customerId, MarketingConsentRequest request, UserPrincipal actor, String ip) {
        Customer customer = find(customerId);
        LocalDateTime now = TimeUtils.now();
        for (MarketingConsent prior : consentRepository.findByCustomer_IdAndChannelAndRevokedAtIsNull(customerId, request.channel())) {
            prior.setConsentGranted(false);
            prior.setRevokedAt(now);
        }
        MarketingConsent consent = new MarketingConsent();
        consent.setCustomer(customer);
        consent.setChannel(request.channel());
        consent.setConsentGranted(Boolean.TRUE.equals(request.consentGranted()));
        consent.setConsentDate(now);
        if (!consent.isConsentGranted()) {
            consent.setRevokedAt(now);
        }
        consent.setNotes(TextUtils.blankToNull(request.notes()));
        MarketingConsent saved = consentRepository.save(consent);
        auditService.record(AuditAction.MARKETING_CONSENT_RECORDED, "Customer", String.valueOf(customerId),
                "Consentimento " + request.channel() + (consent.isConsentGranted() ? " concedido" : " recusado"),
                ip, actor);
        return MarketingConsentResponse.from(saved);
    }

    @Transactional
    public MarketingConsentResponse revokeConsent(Long customerId, Long consentId, UserPrincipal actor, String ip) {
        find(customerId);
        MarketingConsent consent = consentRepository.findByIdAndCustomer_Id(consentId, customerId)
                .orElseThrow(() -> new NotFoundException("Consentimento não encontrado."));
        if (consent.getRevokedAt() == null) {
            consent.setRevokedAt(TimeUtils.now());
        }
        consent.setConsentGranted(false);
        auditService.record(AuditAction.MARKETING_CONSENT_REVOKED, "Customer", String.valueOf(customerId),
                "Consentimento " + consent.getChannel() + " revogado", ip, actor);
        return MarketingConsentResponse.from(consent);
    }

    /**
     * Soft deletion for a GDPR request. Open orders keep the identity so the shop can still
     * fulfill them; the customer is deactivated and marketing is removed. With no open orders
     * the direct identifiers are cleared and historical order snapshots are scrubbed, while
     * the customer row and the financial records stay.
     */
    @Transactional
    public CustomerResponse anonymize(Long id, UserPrincipal actor, String ip) {
        Customer customer = find(id);
        boolean openOrders = orderRepository.existsByCustomer_IdAndStatusIn(id, OPEN_ORDERS);
        revokeAllConsents(id);
        if (openOrders) {
            customer.setActive(false);
            customer.setNotes(withoutMarketingNote(customer.getNotes()));
            auditService.record(AuditAction.CUSTOMER_ANONYMIZED, "Customer", String.valueOf(id),
                    "Cliente desativado e consentimentos removidos. A anonimização fica retida enquanto existirem encomendas em aberto.",
                    ip, actor);
            return CustomerResponse.from(customer);
        }
        customer.setName(ANONYMIZED_NAME);
        customer.setPhone(null);
        customer.setPhoneNormalized(null);
        customer.setEmail(null);
        customer.setNif(null);
        customer.setAddress(null);
        customer.setBirthday(null);
        customer.setNotes(ANONYMIZED_NOTES);
        customer.setActive(false);
        for (Order order : orderRepository.findByCustomer_Id(id)) {
            order.setCustomerName(ANONYMIZED_NAME);
            order.setCustomerPhone(null);
        }
        auditService.record(AuditAction.CUSTOMER_ANONYMIZED, "Customer", String.valueOf(id),
                "Cliente anonimizado. Encomendas históricas mantidas sem dados pessoais.", ip, actor);
        return CustomerResponse.from(customer);
    }

    @Transactional
    public String exportCsv(UserPrincipal actor, String ip) {
        List<Customer> customers = customerRepository.findAllByOrderByNameAsc();
        StringBuilder csv = new StringBuilder();
        csv.append("id;nome;telefone;email;nif;morada;notas;ativo;aniversario;telefone_normalizado\n");
        for (Customer customer : customers) {
            csv.append(customer.getId()).append(';')
                    .append(csvCell(customer.getName())).append(';')
                    .append(csvCell(customer.getPhone())).append(';')
                    .append(csvCell(customer.getEmail())).append(';')
                    .append(csvCell(customer.getNif())).append(';')
                    .append(csvCell(customer.getAddress())).append(';')
                    .append(csvCell(customer.getNotes())).append(';')
                    .append(customer.isActive() ? "sim" : "nao").append(';')
                    .append(customer.getBirthday() == null ? "" : customer.getBirthday().toString()).append(';')
                    .append(csvCell(customer.getPhoneNormalized()))
                    .append('\n');
        }
        auditService.record(AuditAction.CUSTOMER_EXPORTED, "Customer", null,
                "Exportados " + customers.size() + " clientes", ip, actor);
        return csv.toString();
    }

    private Map<Long, CustomerResponse.Stats> statsFor(List<Customer> customers) {
        if (customers.isEmpty()) {
            return Map.of();
        }
        List<Long> ids = customers.stream().map(Customer::getId).toList();
        Map<Long, CustomerResponse.Stats> stats = new HashMap<>();
        for (Object[] row : orderRepository.aggregateStatsByCustomerIds(ids)) {
            Long customerId = (Long) row[0];
            long orderCount = ((Number) row[1]).longValue();
            BigDecimal totalOrderValue = MoneyUtils.money((BigDecimal) row[2]);
            BigDecimal totalPaid = MoneyUtils.money((BigDecimal) row[3]);
            LocalDateTime lastOrderAt = (LocalDateTime) row[4];
            stats.put(customerId, new CustomerResponse.Stats(orderCount, totalOrderValue, totalPaid, lastOrderAt));
        }
        return stats;
    }

    private void apply(Customer customer, CustomerRequest request) {
        String nif = TextUtils.blankToNull(request.nif());
        if (nif != null) {
            boolean taken = customer.getId() == null
                    ? customerRepository.existsByNif(nif)
                    : customerRepository.existsByNifAndIdNot(nif, customer.getId());
            if (taken) {
                throw new BusinessException("Já existe um cliente com esse NIF.");
            }
        }
        customer.setName(request.name().trim());
        customer.setPhone(TextUtils.blankToNull(request.phone()));
        customer.setPhoneNormalized(PhoneUtils.normalize(customer.getPhone()));
        customer.setEmail(normalizeEmail(request.email()));
        customer.setNif(nif);
        customer.setAddress(TextUtils.blankToNull(request.address()));
        customer.setNotes(TextUtils.blankToNull(request.notes()));
        customer.setActive(request.active() == null || request.active());
        if (request.birthday() != null) {
            customer.setBirthday(requireBirthday(request.birthday()));
        }
    }

    private LocalDate requireBirthday(LocalDate birthday) {
        if (birthday.isAfter(TimeUtils.today())) {
            throw new BusinessException("A data de nascimento não pode ser no futuro.");
        }
        if (birthday.getYear() < 1900) {
            throw new BusinessException("A data de nascimento é inválida.");
        }
        return birthday;
    }

    private void revokeAllConsents(Long customerId) {
        LocalDateTime now = TimeUtils.now();
        for (MarketingConsent consent : consentRepository.findByCustomer_IdOrderByConsentDateDescIdDesc(customerId)) {
            consent.setConsentGranted(false);
            if (consent.getRevokedAt() == null) {
                consent.setRevokedAt(now);
            }
        }
    }

    private String withoutMarketingNote(String notes) {
        if (notes == null || notes.isBlank()) {
            return null;
        }
        StringBuilder kept = new StringBuilder();
        for (String line : notes.split("\\R")) {
            if (line.trim().startsWith(MARKETING_NOTE_PREFIX)) {
                continue;
            }
            if (!kept.isEmpty()) {
                kept.append('\n');
            }
            kept.append(line);
        }
        return TextUtils.blankToNull(kept.toString());
    }

    private String normalizeEmail(String email) {
        String value = TextUtils.blankToNull(email);
        return value == null ? null : value.toLowerCase();
    }

    private String csvCell(String value) {
        if (value == null) {
            return "";
        }
        String sanitized = value;
        if (sanitized.startsWith("=") || sanitized.startsWith("+") || sanitized.startsWith("-") || sanitized.startsWith("@")) {
            sanitized = "'" + sanitized;
        }
        boolean quote = sanitized.contains(";") || sanitized.contains("\"") || sanitized.contains("\n") || sanitized.contains("\r");
        sanitized = sanitized.replace("\"", "\"\"");
        return quote ? "\"" + sanitized + "\"" : sanitized;
    }

    private Customer find(Long id) {
        return customerRepository.findById(id).orElseThrow(() -> new NotFoundException("Cliente não encontrado."));
    }
}
