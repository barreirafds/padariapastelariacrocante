package pt.pastelariacrocante.config;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import pt.pastelariacrocante.dto.CreateOrderRequest;
import pt.pastelariacrocante.dto.OrderItemRequest;
import pt.pastelariacrocante.dto.UpdateOrderRequest;
import pt.pastelariacrocante.entity.AppUser;
import pt.pastelariacrocante.entity.OrderItem;
import pt.pastelariacrocante.entity.Role;
import pt.pastelariacrocante.repository.OrderRepository;
import pt.pastelariacrocante.repository.ProductRepository;
import pt.pastelariacrocante.repository.UserRepository;
import pt.pastelariacrocante.security.UserPrincipal;
import pt.pastelariacrocante.service.OrderService;

import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Imports handwritten paper orders from {@code import/paper-orders.json}.
 * Idempotent: an existing paper slip number is skipped. An existing order number without a slip number receives the slip number.
 */
@Component
@Profile("!test")
@Order(100)
public class PaperOrderImporter implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(PaperOrderImporter.class);
    private static final String RESOURCE = "import/paper-orders.json";

    private final ObjectMapper objectMapper;
    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final OrderService orderService;

    public PaperOrderImporter(ObjectMapper objectMapper,
                              OrderRepository orderRepository,
                              ProductRepository productRepository,
                              UserRepository userRepository,
                              OrderService orderService) {
        this.objectMapper = objectMapper;
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.orderService = orderService;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws Exception {
        ClassPathResource resource = new ClassPathResource(RESOURCE);
        if (!resource.exists()) {
            return;
        }
        PaperOrderFile file;
        try (InputStream in = resource.getInputStream()) {
            file = objectMapper.readValue(in, PaperOrderFile.class);
        }
        if (file.orders() == null || file.orders().isEmpty()) {
            return;
        }
        AppUser actor = userRepository.findAll().stream()
                .filter(user -> user.getRole() == Role.ADMINISTRATOR && user.isActive())
                .findFirst()
                .orElse(null);
        if (actor == null) {
            log.info("Paper order import skipped: no active administrator yet");
            return;
        }
        UserPrincipal principal = new UserPrincipal(actor);
        int created = 0;
        int skipped = 0;
        for (PaperOrder order : file.orders()) {
            if (order.orderNumber() == null || order.orderNumber().isBlank()) {
                continue;
            }
            String paperNumber = paperNumber(order.notes());
            if (paperNumber != null && orderRepository.existsByNotesContaining("Nota papel N.º " + paperNumber)) {
                skipped++;
                continue;
            }
            if (orderRepository.existsByOrderNumber(order.orderNumber())) {
                if (paperNumber != null) {
                    attachPaperNumber(order.orderNumber(), order.notes());
                }
                skipped++;
                continue;
            }
            List<OrderItemRequest> items = new ArrayList<>();
            for (PaperItem item : order.items()) {
                var product = productRepository.findByName(item.product())
                        .orElseThrow(() -> new IllegalStateException(
                                "Produto em falta para importação: " + item.product()));
                items.add(new OrderItemRequest(
                        product.getId(),
                        item.quantity() == null ? null : new BigDecimal(item.quantity()),
                        item.weightKg() == null ? null : new BigDecimal(item.weightKg()),
                        null,
                        item.notes()));
            }
            if (items.isEmpty()) {
                log.warn("Skipping paper order {} — no catalog items", order.orderNumber());
                continue;
            }
            CreateOrderRequest request = new CreateOrderRequest(
                    null,
                    order.customerName(),
                    blankToNull(order.customerPhone()),
                    LocalDateTime.parse(order.pickupAt()),
                    order.notes(),
                    items);
            var saved = orderService.create(request, principal, "paper-import");
            orderRepository.findById(saved.id()).ifPresent(entity -> {
                if (!orderRepository.existsByOrderNumber(order.orderNumber())) {
                    entity.setOrderNumber(order.orderNumber());
                    orderRepository.save(entity);
                }
            });

            created++;
        }
        restoreMissingFatias(principal);
        correctCrossedFilhoses(principal);
        correctSugarFreeNotes(principal);
        restoreMissingFogacas(principal);
        if (created > 0 || skipped > 0) {
            log.info("Paper order import finished: created={}, skippedExisting={}", created, skipped);
        }
    }

    private void attachPaperNumber(String orderNumber, String notes) {
        orderRepository.findByOrderNumber(orderNumber).ifPresent((pt.pastelariacrocante.entity.Order existing) -> {
            if (paperNumber(existing.getNotes()) != null) {
                return;
            }
            existing.setNotes(notes);
            orderRepository.save(existing);
            log.info("Paper number added to existing order {}", orderNumber);
        });
    }

    private void restoreMissingFatias(UserPrincipal principal) {
        orderRepository.findFirstByNotesContaining("Nota papel N.º 3073").ifPresent((pt.pastelariacrocante.entity.Order order) -> {
            boolean hasFatias = order.getItems().stream()
                    .anyMatch(item -> "Fatias Douradas".equals(item.getProductName()));
            if (hasFatias) {
                return;
            }
            var fatias = productRepository.findByName("Fatias Douradas")
                    .orElseThrow(() -> new IllegalStateException("Produto em falta para importação: Fatias Douradas"));
            List<OrderItemRequest> items = new ArrayList<>();
            for (OrderItem item : order.getItems()) {
                items.add(new OrderItemRequest(
                        item.getProduct().getId(),
                        item.getQuantity(),
                        item.getWeightKg(),
                        item.getFinalWeightKg(),
                        item.getNotes()));
            }
            items.add(new OrderItemRequest(fatias.getId(), new BigDecimal("12"), null, null, null));
            orderService.update(order.getId(), new UpdateOrderRequest(
                    order.getCustomer() == null ? null : order.getCustomer().getId(),
                    order.getCustomerName(),
                    order.getCustomerPhone(),
                    order.getPickupAt(),
                    "Nota papel N.º 3073. Pudim de Ovo riscado na nota (não importado).",
                    items,
                    order.getVersion().longValue()), principal, "paper-import");
            log.info("Added 12 Fatias Douradas to paper order 3073");
        });
    }

    private void correctCrossedFilhoses(UserPrincipal principal) {
        orderRepository.findFirstByNotesContaining("Nota papel N.º 3088").ifPresent((pt.pastelariacrocante.entity.Order order) -> {
            boolean hasFilhoses = order.getItems().stream()
                    .anyMatch(item -> "Filhoses".equals(item.getProductName()));
            String notes = order.getNotes() == null ? "" : order.getNotes();
            if (!hasFilhoses && notes.contains("Filhoses riscados")) {
                return;
            }
            List<OrderItemRequest> items = new ArrayList<>();
            for (OrderItem item : order.getItems()) {
                if ("Filhoses".equals(item.getProductName())) {
                    continue;
                }
                items.add(itemRequest(item));
            }
            if (items.isEmpty()) {
                return;
            }
            orderService.update(order.getId(), new UpdateOrderRequest(
                    order.getCustomer() == null ? null : order.getCustomer().getId(),
                    order.getCustomerName(),
                    order.getCustomerPhone(),
                    order.getPickupAt(),
                    "Nota papel N.º 3088. Nota: «Se Der». Filhoses riscados (não importados). Ano na nota 2028; usado 2026.",
                    items,
                    order.getVersion().longValue()), principal, "paper-import");
            log.info("Removed crossed-out Filhoses from paper order 3088");
        });
    }

    private void correctSugarFreeNotes(UserPrincipal principal) {
        orderRepository.findFirstByNotesContaining("Nota papel N.º 3028").ifPresent((pt.pastelariacrocante.entity.Order order) -> {
            boolean needsCoscoroes = order.getItems().stream()
                    .anyMatch(item -> "Coscorões".equals(item.getProductName()) && isBlank(item.getNotes()));
            boolean needsFilhoses = order.getItems().stream()
                    .anyMatch(item -> "Filhoses".equals(item.getProductName()) && isBlank(item.getNotes()));
            if (!needsCoscoroes && !needsFilhoses) {
                return;
            }
            List<OrderItemRequest> items = new ArrayList<>();
            for (OrderItem item : order.getItems()) {
                String notes = item.getNotes();
                if ("Coscorões".equals(item.getProductName()) && isBlank(notes)) {
                    notes = "6 sem açúcar";
                } else if ("Filhoses".equals(item.getProductName()) && isBlank(notes)) {
                    notes = "5 sem açúcar";
                }
                items.add(new OrderItemRequest(
                        item.getProduct().getId(),
                        item.getQuantity(),
                        item.getWeightKg(),
                        item.getFinalWeightKg(),
                        notes));
            }
            orderService.update(order.getId(), new UpdateOrderRequest(
                    order.getCustomer() == null ? null : order.getCustomer().getId(),
                    order.getCustomerName(),
                    order.getCustomerPhone(),
                    order.getPickupAt(),
                    order.getNotes(),
                    items,
                    order.getVersion().longValue()), principal, "paper-import");
            log.info("Added sugar-free notes to paper order 3028");
        });
    }

    private void restoreMissingFogacas(UserPrincipal principal) {
        orderRepository.findFirstByNotesContaining("Nota papel N.º 3075").ifPresent((pt.pastelariacrocante.entity.Order order) -> {
            boolean hasFogaca = order.getItems().stream()
                    .anyMatch(item -> "Fogaça".equals(item.getProductName()));
            if (hasFogaca) {
                return;
            }
            var fogaca = productRepository.findByName("Fogaça")
                    .orElseThrow(() -> new IllegalStateException("Produto em falta para importação: Fogaça"));
            List<OrderItemRequest> items = new ArrayList<>();
            for (OrderItem item : order.getItems()) {
                items.add(itemRequest(item));
            }
            items.add(new OrderItemRequest(fogaca.getId(), new BigDecimal("2"), new BigDecimal("0.800"), null,
                    "Fatiadas; peso estimado (a confirmar)"));
            orderService.update(order.getId(), new UpdateOrderRequest(
                    order.getCustomer() == null ? null : order.getCustomer().getId(),
                    order.getCustomerName(),
                    order.getCustomerPhone(),
                    order.getPickupAt(),
                    order.getNotes(),
                    items,
                    order.getVersion().longValue()), principal, "paper-import");
            log.info("Added 2 Fogaça to paper order 3075");
        });
    }

    private static OrderItemRequest itemRequest(OrderItem item) {
        return new OrderItemRequest(
                item.getProduct().getId(),
                item.getQuantity(),
                item.getWeightKg(),
                item.getFinalWeightKg(),
                item.getNotes());
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static String paperNumber(String notes) {
        if (notes == null) {
            return null;
        }
        java.util.regex.Matcher matcher = java.util.regex.Pattern
                .compile("Nota papel N\\.?[ºo°.]?\\s*(\\d+)", java.util.regex.Pattern.CASE_INSENSITIVE)
                .matcher(notes);
        return matcher.find() ? matcher.group(1) : null;
    }

    private static String blankToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record PaperOrderFile(List<PaperOrder> orders) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record PaperOrder(
            String orderNumber,
            String customerName,
            String customerPhone,
            String pickupAt,
            String notes,
            List<PaperItem> items
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record PaperItem(
            String product,
            String quantity,
            String weightKg,
            String notes
    ) {
    }
}
