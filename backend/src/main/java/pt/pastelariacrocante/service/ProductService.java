package pt.pastelariacrocante.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.pastelariacrocante.dto.PageResponse;
import pt.pastelariacrocante.dto.ProductRequest;
import pt.pastelariacrocante.dto.ProductResponse;
import pt.pastelariacrocante.entity.AuditAction;
import pt.pastelariacrocante.entity.PricingType;
import pt.pastelariacrocante.entity.Product;
import pt.pastelariacrocante.exception.BusinessException;
import pt.pastelariacrocante.exception.NotFoundException;
import pt.pastelariacrocante.repository.ProductRepository;
import pt.pastelariacrocante.security.UserPrincipal;
import pt.pastelariacrocante.util.MoneyUtils;
import pt.pastelariacrocante.util.TextUtils;

import java.math.BigDecimal;
import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final AuditService auditService;

    public ProductService(ProductRepository productRepository, AuditService auditService) {
        this.productRepository = productRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> list(String query, String category, Boolean active, Pageable pageable) {
        Specification<Product> specification = (root, cq, cb) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            if (query != null && !query.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("name")), "%" + query.trim().toLowerCase() + "%"));
            }
            if (category != null && !category.isBlank()) {
                predicates.add(cb.equal(root.get("category"), category.trim()));
            }
            if (active != null) {
                predicates.add(cb.equal(root.get("active"), active));
            }
            return cb.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
        };
        Page<ProductResponse> page = productRepository.findAll(specification, pageable).map(ProductResponse::from);
        return PageResponse.of(page);
    }

    @Transactional(readOnly = true)
    public ProductResponse get(Long id) {
        return ProductResponse.from(find(id));
    }

    @Transactional(readOnly = true)
    public List<String> categories() {
        return productRepository.findDistinctCategories();
    }

    @Transactional
    public ProductResponse create(ProductRequest request, UserPrincipal actor, String ip) {
        String name = request.name().trim();
        if (productRepository.existsByNameIgnoreCase(name)) {
            throw new BusinessException("Já existe um produto com esse nome.");
        }
        Product product = new Product();
        apply(product, request);
        Product saved = productRepository.save(product);
        auditService.record(AuditAction.PRODUCT_CREATED, "Product", String.valueOf(saved.getId()),
                "Criado " + saved.getName(), ip, actor);
        return ProductResponse.from(saved);
    }

    @Transactional
    public ProductResponse update(Long id, ProductRequest request, UserPrincipal actor, String ip) {
        Product product = find(id);
        String name = request.name().trim();
        if (productRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new BusinessException("Já existe um produto com esse nome.");
        }
        String before = priceSummary(product);
        apply(product, request);
        String after = priceSummary(product);
        auditService.record(AuditAction.PRODUCT_UPDATED, "Product", String.valueOf(product.getId()),
                "Atualizado " + product.getName() + ". Preços: " + before + " -> " + after, ip, actor);
        return ProductResponse.from(product);
    }

    @Transactional
    public ProductResponse setActive(Long id, boolean active, UserPrincipal actor, String ip) {
        Product product = find(id);
        product.setActive(active);
        AuditAction action = active ? AuditAction.PRODUCT_UPDATED : AuditAction.PRODUCT_DEACTIVATED;
        auditService.record(action, "Product", String.valueOf(product.getId()),
                (active ? "Ativado " : "Desativado ") + product.getName(), ip, actor);
        return ProductResponse.from(product);
    }

    private void apply(Product product, ProductRequest request) {
        PricingType type = request.pricingType();
        product.setName(request.name().trim());
        product.setCategory(request.category().trim());
        product.setPricingType(type);
        product.setActive(request.active() == null || request.active());
        switch (type) {
            case UNIT -> {
                product.setUnitPrice(requiredMoney(request.unitPrice(), "O preço unitário é obrigatório."));
                product.setPricePerKg(null);
                product.setHybridThreshold(null);
            }
            case WEIGHT -> {
                product.setUnitPrice(null);
                product.setPricePerKg(requiredMoney(request.pricePerKg(), "O preço por quilograma é obrigatório."));
                product.setHybridThreshold(null);
            }
            case HYBRID -> {
                product.setUnitPrice(requiredMoney(request.unitPrice(), "O preço unitário é obrigatório."));
                product.setPricePerKg(requiredMoney(request.pricePerKg(), "O preço por quilograma é obrigatório."));
                if (request.hybridThreshold() == null || request.hybridThreshold() < 1) {
                    throw new BusinessException("O limiar híbrido é obrigatório.");
                }
                product.setHybridThreshold(request.hybridThreshold());
            }
        }
    }

    private BigDecimal requiredMoney(BigDecimal value, String message) {
        if (!MoneyUtils.isPositive(value)) {
            throw new BusinessException(message);
        }
        return MoneyUtils.money(value);
    }

    private String priceSummary(Product product) {
        return product.getPricingType()
                + " unit=" + text(product.getUnitPrice())
                + " kg=" + text(product.getPricePerKg())
                + " limiar=" + TextUtils.blankToNull(product.getHybridThreshold() == null ? null : product.getHybridThreshold().toString());
    }

    private String text(BigDecimal value) {
        return value == null ? "-" : value.toPlainString();
    }

    private Product find(Long id) {
        return productRepository.findById(id).orElseThrow(() -> new NotFoundException("Produto não encontrado."));
    }
}
