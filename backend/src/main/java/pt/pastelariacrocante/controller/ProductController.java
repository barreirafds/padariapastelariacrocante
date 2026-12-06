package pt.pastelariacrocante.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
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
import pt.pastelariacrocante.dto.PageResponse;
import pt.pastelariacrocante.dto.ProductPriceHistoryResponse;
import pt.pastelariacrocante.dto.ProductRequest;
import pt.pastelariacrocante.dto.ProductResponse;
import pt.pastelariacrocante.security.SecurityUtils;
import pt.pastelariacrocante.service.ProductService;

import java.util.List;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    public PageResponse<ProductResponse> list(@RequestParam(required = false) String q,
                                               @RequestParam(required = false) String category,
                                               @RequestParam(required = false) Boolean active,
                                               @PageableDefault(size = 50, sort = "name", direction = Sort.Direction.ASC) Pageable pageable) {
        return productService.list(q, category, active, pageable);
    }

    @GetMapping("/categories")
    public List<String> categories() {
        return productService.categories();
    }

    @GetMapping("/{id}")
    public ProductResponse get(@PathVariable Long id) {
        return productService.get(id);
    }

    @GetMapping("/{id}/price-history")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public List<ProductPriceHistoryResponse> priceHistory(@PathVariable Long id) {
        return productService.priceHistory(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ProductResponse create(@Valid @RequestBody ProductRequest request, HttpServletRequest httpRequest) {
        return productService.create(request, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ProductResponse update(@PathVariable Long id, @Valid @RequestBody ProductRequest request, HttpServletRequest httpRequest) {
        return productService.update(id, request, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }

    @PatchMapping("/{id}/active")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ProductResponse setActive(@PathVariable Long id, @Valid @RequestBody ActiveRequest request, HttpServletRequest httpRequest) {
        return productService.setActive(id, request.active(), SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }
}
