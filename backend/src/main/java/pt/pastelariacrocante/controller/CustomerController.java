package pt.pastelariacrocante.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pt.pastelariacrocante.dto.ActiveRequest;
import pt.pastelariacrocante.dto.CustomerRequest;
import pt.pastelariacrocante.dto.CustomerResponse;
import pt.pastelariacrocante.dto.MarketingConsentRequest;
import pt.pastelariacrocante.dto.MarketingConsentResponse;
import pt.pastelariacrocante.dto.PageResponse;
import pt.pastelariacrocante.security.SecurityUtils;
import pt.pastelariacrocante.service.CustomerService;

import java.util.List;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @GetMapping
    public PageResponse<CustomerResponse> list(@RequestParam(required = false) String q,
                                                @RequestParam(required = false) Boolean active,
                                                @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable) {
        return customerService.list(q, active, pageable);
    }

    @GetMapping(value = "/export", produces = "text/csv")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<String> export(HttpServletRequest httpRequest) {
        String csv = customerService.exportCsv(SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"clientes.csv\"")
                .contentType(new MediaType("text", "csv"))
                .body(csv);
    }

    @GetMapping("/{id}")
    public CustomerResponse get(@PathVariable Long id) {
        return customerService.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CustomerResponse create(@Valid @RequestBody CustomerRequest request, HttpServletRequest httpRequest) {
        return customerService.create(request, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }

    @PutMapping("/{id}")
    public CustomerResponse update(@PathVariable Long id, @Valid @RequestBody CustomerRequest request, HttpServletRequest httpRequest) {
        return customerService.update(id, request, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }

    @PatchMapping("/{id}/active")
    public CustomerResponse setActive(@PathVariable Long id, @Valid @RequestBody ActiveRequest request, HttpServletRequest httpRequest) {
        return customerService.setActive(id, request.active(), SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }

    @GetMapping("/{id}/marketing-consents")
    public List<MarketingConsentResponse> listConsents(@PathVariable Long id) {
        return customerService.listConsents(id);
    }

    @PostMapping("/{id}/marketing-consents")
    @ResponseStatus(HttpStatus.CREATED)
    public MarketingConsentResponse recordConsent(@PathVariable Long id,
                                                   @Valid @RequestBody MarketingConsentRequest request,
                                                   HttpServletRequest httpRequest) {
        return customerService.recordConsent(id, request, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }

    @PostMapping("/{id}/marketing-consents/{consentId}/revoke")
    public MarketingConsentResponse revokeConsent(@PathVariable Long id,
                                                   @PathVariable Long consentId,
                                                   HttpServletRequest httpRequest) {
        return customerService.revokeConsent(id, consentId, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }

    @PostMapping("/{id}/anonymize")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public CustomerResponse anonymize(@PathVariable Long id, HttpServletRequest httpRequest) {
        return customerService.anonymize(id, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }
}
