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
import pt.pastelariacrocante.service.OrderNumberService;
import pt.pastelariacrocante.service.OrderService;

import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Imports handwritten paper orders from {@code import/paper-orders.json}.
 * Idempotent: an existing paper slip number is skipped. If the preferred order number is already used by another slip, the new slip is still created with the next free number.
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
    private final OrderNumberService orderNumberService;

    public PaperOrderImporter(ObjectMapper objectMapper,
                              OrderRepository orderRepository,
                              ProductRepository productRepository,
                              UserRepository userRepository,
                              OrderService orderService,
                              OrderNumberService orderNumberService) {
        this.objectMapper = objectMapper;
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.orderService = orderService;
        this.orderNumberService = orderNumberService;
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
                // A manually created order may already use this number. Keep going so a new paper slip is not dropped.
                log.info("Paper order {} will be created with the next free order number because {} is already used",
                        paperNumber, order.orderNumber());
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
                if (!order.orderNumber().equals(entity.getOrderNumber())
                        && !orderRepository.existsByOrderNumber(order.orderNumber())) {
                    entity.setOrderNumber(order.orderNumber());
                    orderRepository.save(entity);
                }
                bumpSequence(entity.getOrderNumber());
            });

            created++;
        }
        restoreMissingFatias(principal);
        correctCrossedFilhoses(principal);
        correctSugarFreeNotes(principal);
        restoreMissingFogacas(principal);
        correctHelderJamon(principal);
        restoreMissingPaoForma(principal);
        correctJoanaPickup(principal);
        correctMisreadGemeosOn3013(principal);
        applyPricedPaperExtras(principal);
        if (created > 0 || skipped > 0) {
            log.info("Paper order import finished: created={}, skippedExisting={}", created, skipped);
        }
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

    private void correctHelderJamon(UserPrincipal principal) {
        orderRepository.findFirstByNotesContaining("Nota papel N.º 3061").ifPresent((pt.pastelariacrocante.entity.Order order) -> {
            boolean hasJamón = order.getItems().stream()
                    .anyMatch(item -> "Pão de Jamón".equals(item.getProductName()));
            boolean hasForma = order.getItems().stream()
                    .anyMatch(item -> "Pão de Forma".equals(item.getProductName()));
            if (hasJamón && !hasForma) {
                return;
            }
            var jamon = productRepository.findByName("Pão de Jamón")
                    .orElseThrow(() -> new IllegalStateException("Produto em falta para importação: Pão de Jamón"));
            List<OrderItemRequest> items = new ArrayList<>();
            for (OrderItem item : order.getItems()) {
                if ("Pão de Forma".equals(item.getProductName())) {
                    continue;
                }
                items.add(itemRequest(item));
            }
            if (!hasJamón) {
                items.add(new OrderItemRequest(jamon.getId(), new BigDecimal("1"), new BigDecimal("1.000"), null,
                        "Peso estimado 1 kg"));
            }
            if (items.isEmpty()) {
                return;
            }
            orderService.update(order.getId(), new UpdateOrderRequest(
                    order.getCustomer() == null ? null : order.getCustomer().getId(),
                    order.getCustomerName(),
                    order.getCustomerPhone(),
                    order.getPickupAt(),
                    "Nota papel N.º 3061.",
                    items,
                    order.getVersion().longValue()), principal, "paper-import");
            log.info("Corrected paper order 3061 from Pão de Forma to Pão de Jamón");
        });
    }

    private void restoreMissingPaoForma(UserPrincipal principal) {
        orderRepository.findFirstByNotesContaining("Nota papel N.º 3086").ifPresent((pt.pastelariacrocante.entity.Order order) -> {
            boolean hasForma = order.getItems().stream()
                    .anyMatch(item -> "Pão de Forma".equals(item.getProductName()));
            if (hasForma) {
                return;
            }
            var forma = productRepository.findByName("Pão de Forma")
                    .orElseThrow(() -> new IllegalStateException("Produto em falta para importação: Pão de Forma"));
            List<OrderItemRequest> items = new ArrayList<>();
            items.add(new OrderItemRequest(forma.getId(), new BigDecimal("1"), null, null, null));
            for (OrderItem item : order.getItems()) {
                items.add(itemRequest(item));
            }
            orderService.update(order.getId(), new UpdateOrderRequest(
                    order.getCustomer() == null ? null : order.getCustomer().getId(),
                    order.getCustomerName(),
                    order.getCustomerPhone(),
                    order.getPickupAt(),
                    "Nota papel N.º 3086.",
                    items,
                    order.getVersion().longValue()), principal, "paper-import");
            log.info("Added Pão de Forma to paper order 3086");
        });
    }

    private void correctJoanaPickup(UserPrincipal principal) {
        orderRepository.findFirstByNotesContaining("Nota papel N.º 3040").ifPresent((pt.pastelariacrocante.entity.Order order) -> {
            var expected = java.time.LocalDateTime.parse("2026-12-24T18:00:00");
            String notes = "Nota papel N.º 3040. Hora na nota 18:00.";
            if (expected.equals(order.getPickupAt()) && notes.equals(order.getNotes())) {
                return;
            }
            List<OrderItemRequest> items = new ArrayList<>();
            for (OrderItem item : order.getItems()) {
                items.add(itemRequest(item));
            }
            if (items.isEmpty()) {
                return;
            }
            orderService.update(order.getId(), new UpdateOrderRequest(
                    order.getCustomer() == null ? null : order.getCustomer().getId(),
                    order.getCustomerName(),
                    order.getCustomerPhone(),
                    expected,
                    notes,
                    items,
                    order.getVersion().longValue()), principal, "paper-import");
            log.info("Corrected pickup time on paper order 3040 to 18:00");
        });
    }

    private void correctMisreadGemeosOn3013(UserPrincipal principal) {
        orderRepository.findFirstByNotesContaining("Nota papel N.º 3013").ifPresent(order -> {
            String notes = order.getNotes() == null ? "" : order.getNotes();
            if (!notes.contains("Gêmeos") && !notes.contains("Gemeos")) {
                return;
            }
            List<OrderItemRequest> items = currentItems(order);
            if (items.isEmpty()) {
                return;
            }
            orderService.update(order.getId(), new UpdateOrderRequest(
                    order.getCustomer() == null ? null : order.getCustomer().getId(),
                    order.getCustomerName(),
                    order.getCustomerPhone(),
                    order.getPickupAt(),
                    "Nota papel N.º 3013.",
                    items,
                    order.getVersion().longValue()), principal, "paper-import");
            log.info("Corrected paper order 3013: last line is Fogaça, not Gêmeos");
        });
    }

    private void applyPricedPaperExtras(UserPrincipal principal) {
        addMissingLine(principal, "3011", "Castanhas de Nozes", "6", "0.600",
                "Na nota: nozes cascas. Peso estimado 0,6 kg (a confirmar)",
                "Nota papel N.º 3011. Sem telefone na nota.");
        addMissingLine(principal, "3019", "Golfiados", "4", null, null,
                "Nota papel N.º 3019.");
        addMissingLine(principal, "3021", "Cachitos", "6", null, null,
                "Nota papel N.º 3021.");
        addMissingLine(principal, "3029", "Ponche Crema", "1", null, null,
                "Nota papel N.º 3029.");
        addMissingLine(principal, "3040", "Mil-folhas Grande", "1", null, null,
                "Nota papel N.º 3040. Hora na nota 18:00.");
        addMissingLine(principal, "3071", "Ponche Crema", "1", null,
                "Na nota: Ponche Crem (separado)",
                "Nota papel N.º 3071.");
        addMissingLine(principal, "3096", "Torta de Chocolate Pequena", "1", null, null,
                "Nota papel N.º 3096.");
        addMissingLine(principal, "3107", "Fios de Ovos", "1", "0.500",
                "Na nota: 500g Trouxas de fios. Registado como Fios de Ovos.",
                "Nota papel N.º 3107. Na nota «Tarte de Laranja» registada como Torta de Laranja. Na nota: 500g Trouxas de fios, registado como Fios de Ovos. Queijadas de ovos riscadas (não importadas).");
        addMissingLine(principal, "3116", "Bolo Brigadeiro com Nozes", "1", null, null,
                "Nota papel N.º 3116.");
        addMissingLine(principal, "3120", "Miniaturas Salgadas de Chourição", "8", "0.400",
                "Na nota lido como Chamuças; é chouriço. Peso estimado",
                "Nota papel N.º 3120. Nome na nota parcialmente riscado; lido como Marisia Broças. Mini salgado «Frios» registado como Fiambre (confirmar).");
        addMissingLine(principal, "3121", "Castanhas de Nozes", "6", "0.600",
                "Na nota: Cascas (Nozes). Peso estimado 0,6 kg (a confirmar)",
                "Nota papel N.º 3121. Telefones na nota: 969721299 e 913976607.");
        addMissingLine(principal, "3137", "Pão da Avó", "2", "0.800",
                "Na nota: Pão de Sêmea. Peso estimado 0,4 kg/un (a confirmar)",
                "Nota papel N.º 3137. Ano omitido na nota; usado 2026.");
        addMissingLine(principal, "3142", "Tequenhos (10)", "1", null,
                "Na nota: 10 tequenhos",
                "Nota papel N.º 3142. Ano omitido na nota; usado 2026.");
    }

    private void addMissingLine(UserPrincipal principal,
                                String paperNumber,
                                String productName,
                                String quantity,
                                String weightKg,
                                String itemNotes,
                                String orderNotes) {
        orderRepository.findFirstByNotesContaining("Nota papel N.º " + paperNumber).ifPresent(order -> {
            boolean hasProduct = order.getItems().stream()
                    .anyMatch(item -> productName.equals(item.getProductName()));
            String notes = order.getNotes() == null ? "" : order.getNotes();
            if (hasProduct && orderNotes.equals(notes)) {
                return;
            }
            var product = productRepository.findByName(productName)
                    .orElseThrow(() -> new IllegalStateException("Produto em falta para importação: " + productName));
            List<OrderItemRequest> items = currentItems(order);
            if (!hasProduct) {
                items.add(new OrderItemRequest(
                        product.getId(),
                        quantity == null ? null : new BigDecimal(quantity),
                        weightKg == null ? null : new BigDecimal(weightKg),
                        null,
                        itemNotes));
            }
            if (items.isEmpty()) {
                return;
            }
            orderService.update(order.getId(), new UpdateOrderRequest(
                    order.getCustomer() == null ? null : order.getCustomer().getId(),
                    order.getCustomerName(),
                    order.getCustomerPhone(),
                    order.getPickupAt(),
                    orderNotes,
                    items,
                    order.getVersion().longValue()), principal, "paper-import");
            log.info("Added {} to paper order {}", productName, paperNumber);
        });
    }

    private static List<OrderItemRequest> currentItems(pt.pastelariacrocante.entity.Order order) {
        List<OrderItemRequest> items = new ArrayList<>();
        for (OrderItem item : order.getItems()) {
            items.add(itemRequest(item));
        }
        return items;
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

    private void bumpSequence(String orderNumber) {
        if (orderNumber == null) {
            return;
        }
        java.util.regex.Matcher matcher = java.util.regex.Pattern
                .compile("(\\d{4})-(\\d+)$")
                .matcher(orderNumber);
        if (!matcher.find()) {
            return;
        }
        orderNumberService.ensureAtLeast(Integer.parseInt(matcher.group(1)), Integer.parseInt(matcher.group(2)));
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
