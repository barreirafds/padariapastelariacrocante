package pt.pastelariacrocante.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.pastelariacrocante.dto.CustomerRequest;
import pt.pastelariacrocante.dto.CustomerResponse;
import pt.pastelariacrocante.dto.PageResponse;
import pt.pastelariacrocante.entity.AuditAction;
import pt.pastelariacrocante.entity.Customer;
import pt.pastelariacrocante.exception.BusinessException;
import pt.pastelariacrocante.exception.NotFoundException;
import pt.pastelariacrocante.repository.CustomerRepository;
import pt.pastelariacrocante.security.UserPrincipal;
import pt.pastelariacrocante.util.TextUtils;

import java.util.List;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final AuditService auditService;

    public CustomerService(CustomerRepository customerRepository, AuditService auditService) {
        this.customerRepository = customerRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public PageResponse<CustomerResponse> list(String query, Boolean active, Pageable pageable) {
        Specification<Customer> specification = (root, cq, cb) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            if (query != null && !query.isBlank()) {
                String like = "%" + query.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), like),
                        cb.like(cb.lower(root.get("phone")), like),
                        cb.like(cb.lower(root.get("email")), like),
                        cb.like(cb.lower(root.get("nif")), like)
                ));
            }
            if (active != null) {
                predicates.add(cb.equal(root.get("active"), active));
            }
            return cb.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
        };
        Page<CustomerResponse> page = customerRepository.findAll(specification, pageable).map(CustomerResponse::from);
        return PageResponse.of(page);
    }

    @Transactional(readOnly = true)
    public CustomerResponse get(Long id) {
        return CustomerResponse.from(find(id));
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

    @Transactional
    public String exportCsv(UserPrincipal actor, String ip) {
        List<Customer> customers = customerRepository.findAllByOrderByNameAsc();
        StringBuilder csv = new StringBuilder();
        csv.append("id;nome;telefone;email;nif;morada;notas;ativo\n");
        for (Customer customer : customers) {
            csv.append(customer.getId()).append(';')
                    .append(csvCell(customer.getName())).append(';')
                    .append(csvCell(customer.getPhone())).append(';')
                    .append(csvCell(customer.getEmail())).append(';')
                    .append(csvCell(customer.getNif())).append(';')
                    .append(csvCell(customer.getAddress())).append(';')
                    .append(csvCell(customer.getNotes())).append(';')
                    .append(customer.isActive() ? "sim" : "nao")
                    .append('\n');
        }
        auditService.record(AuditAction.CUSTOMER_EXPORTED, "Customer", null,
                "Exportados " + customers.size() + " clientes", ip, actor);
        return csv.toString();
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
        customer.setEmail(normalizeEmail(request.email()));
        customer.setNif(nif);
        customer.setAddress(TextUtils.blankToNull(request.address()));
        customer.setNotes(TextUtils.blankToNull(request.notes()));
        customer.setActive(request.active() == null || request.active());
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
