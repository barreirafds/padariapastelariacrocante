package pt.pastelariacrocante.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.pastelariacrocante.dto.CreateOrderRequest;
import pt.pastelariacrocante.dto.OrderItemRequest;
import pt.pastelariacrocante.dto.OrderResponse;
import pt.pastelariacrocante.dto.PageResponse;
import pt.pastelariacrocante.dto.PaymentRequest;
import pt.pastelariacrocante.dto.RefundRequest;
import pt.pastelariacrocante.dto.StatusChangeRequest;
import pt.pastelariacrocante.dto.UpdateOrderRequest;
import pt.pastelariacrocante.entity.AppUser;
import pt.pastelariacrocante.entity.AuditAction;
import pt.pastelariacrocante.entity.BusinessSettings;
import pt.pastelariacrocante.entity.Customer;
import pt.pastelariacrocante.entity.Order;
import pt.pastelariacrocante.entity.OrderItem;
import pt.pastelariacrocante.entity.OrderStatus;
import pt.pastelariacrocante.entity.Payment;
import pt.pastelariacrocante.entity.PaymentMethod;
import pt.pastelariacrocante.entity.PaymentStatus;
import pt.pastelariacrocante.entity.Product;
import pt.pastelariacrocante.entity.TransactionType;
import pt.pastelariacrocante.exception.BusinessException;
import pt.pastelariacrocante.exception.ConflictException;
import pt.pastelariacrocante.exception.NotFoundException;
import pt.pastelariacrocante.repository.CustomerRepository;
import pt.pastelariacrocante.repository.OrderRepository;
import pt.pastelariacrocante.repository.OrderSpecifications;
import pt.pastelariacrocante.repository.ProductRepository;
import pt.pastelariacrocante.repository.UserRepository;
import pt.pastelariacrocante.security.UserPrincipal;
import pt.pastelariacrocante.service.PricingService.DepositQuote;
import pt.pastelariacrocante.service.PricingService.LineQuote;
import pt.pastelariacrocante.util.MoneyUtils;
import pt.pastelariacrocante.util.TextUtils;
import pt.pastelariacrocante.util.TimeUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class OrderService {

    private static final Map<OrderStatus, Set<OrderStatus>> TRANSITIONS = new EnumMap<>(OrderStatus.class);

    static {
        TRANSITIONS.put(OrderStatus.PENDING, EnumSet.of(OrderStatus.IN_PREPARATION, OrderStatus.CANCELLED));
        TRANSITIONS.put(OrderStatus.IN_PREPARATION, EnumSet.of(OrderStatus.READY, OrderStatus.PENDING, OrderStatus.CANCELLED));
        TRANSITIONS.put(OrderStatus.READY, EnumSet.of(OrderStatus.DELIVERED, OrderStatus.IN_PREPARATION, OrderStatus.CANCELLED));
        TRANSITIONS.put(OrderStatus.DELIVERED, EnumSet.noneOf(OrderStatus.class));
        TRANSITIONS.put(OrderStatus.CANCELLED, EnumSet.noneOf(OrderStatus.class));
    }

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final UserRepository userRepository;
    private final PricingService pricingService;
    private final OrderNumberService orderNumberService;
    private final SettingsService settingsService;
    private final AuditService auditService;

    public OrderService(OrderRepository orderRepository,
                        ProductRepository productRepository,
                        CustomerRepository customerRepository,
                        UserRepository userRepository,
                        PricingService pricingService,
                        OrderNumberService orderNumberService,
                        SettingsService settingsService,
                        AuditService auditService) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.userRepository = userRepository;
        this.pricingService = pricingService;
        this.orderNumberService = orderNumberService;
        this.settingsService = settingsService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> list(OrderStatus status,
                                             pt.pastelariacrocante.entity.PaymentStatus paymentStatus,
                                             Long customerId,
                                             LocalDate from,
                                             LocalDate to,
                                             String query,
                                             Boolean overdue,
                                             Pageable pageable) {
        BusinessSettings settings = settingsService.getEntity();
        LocalDateTime rangeFrom = from == null ? null : from.atStartOfDay();
        LocalDateTime rangeTo = to == null ? null : to.plusDays(1).atStartOfDay();
        LocalDateTime cutoff = TimeUtils.now().minusMinutes(settings.getOverdueMinutes());
        Page<Order> page = orderRepository.findAll(
                OrderSpecifications.filter(status, paymentStatus, customerId, rangeFrom, rangeTo, query, overdue, cutoff),
                pageable);
        Page<OrderResponse> mapped = page.map(order -> OrderResponse.from(order, isOverdue(order, settings)));
        return PageResponse.of(mapped);
    }

    @Transactional(readOnly = true)
    public OrderResponse get(Long id) {
        BusinessSettings settings = settingsService.getEntity();
        Order order = find(id);
        return OrderResponse.from(order, isOverdue(order, settings));
    }

    @Transactional
    public OrderResponse create(CreateOrderRequest request, UserPrincipal actor, String ip) {
        BusinessSettings settings = settingsService.getEntity();
        Order order = new Order();
        order.setOrderNumber(orderNumberService.nextOrderNumber(TimeUtils.now().getYear()));
        order.setStatus(OrderStatus.PENDING);
        order.setPaymentStatus(PaymentStatus.UNPAID);
        order.setAmountPaid(MoneyUtils.ZERO);
        order.setCreatedBy(userRepository.getReferenceById(actor.getId()));
        applyHeader(order, request.customerId(), request.customerName(), request.customerPhone(), request.pickupAt(), request.notes());
        replaceItems(order, request.items());
        applyTotals(order, settings);
        Order saved = orderRepository.saveAndFlush(order);
        auditService.record(AuditAction.ORDER_CREATED, "Order", String.valueOf(saved.getId()),
                "Criada " + saved.getOrderNumber() + " total " + MoneyUtils.euro(saved.getTotal()), ip, actor);
        return OrderResponse.from(saved, isOverdue(saved, settings));
    }

    @Transactional
    public OrderResponse update(Long id, UpdateOrderRequest request, UserPrincipal actor, String ip) {
        Order order = find(id);
        assertVersion(order, request.version());
        if (order.getStatus() == OrderStatus.DELIVERED || order.getStatus() == OrderStatus.CANCELLED) {
            throw new BusinessException("A encomenda já não pode ser alterada.");
        }
        BusinessSettings settings = settingsService.getEntity();
        applyHeader(order, request.customerId(), request.customerName(), request.customerPhone(), request.pickupAt(), request.notes());
        replaceItems(order, request.items());
        applyTotals(order, settings);
        settleOverpayment(order, actor, "Reembolso automático de pagamento em excesso após alteração da encomenda.");
        orderRepository.flush();
        auditService.record(AuditAction.ORDER_UPDATED, "Order", String.valueOf(order.getId()),
                "Atualizada " + order.getOrderNumber() + " total " + MoneyUtils.euro(order.getTotal()), ip, actor);
        return OrderResponse.from(order, isOverdue(order, settings));
    }

    @Transactional
    public OrderResponse changeStatus(Long id, StatusChangeRequest request, UserPrincipal actor, String ip) {
        Order order = find(id);
        assertVersion(order, request.version());
        BusinessSettings settings = settingsService.getEntity();
        OrderStatus target = request.status();
        if (target == order.getStatus()) {
            return OrderResponse.from(order, isOverdue(order, settings));
        }
        if (!TRANSITIONS.get(order.getStatus()).contains(target)) {
            throw new BusinessException("Transição de estado inválida: " + order.getStatus().label() + " → " + target.label() + ".");
        }
        if (target == OrderStatus.CANCELLED && order.getAmountPaid().signum() > 0) {
            throw new BusinessException("Reembolse os pagamentos antes de cancelar a encomenda.");
        }
        if (target == OrderStatus.IN_PREPARATION || target == OrderStatus.READY || target == OrderStatus.DELIVERED) {
            requireDeposit(order);
        }
        order.setStatus(target);
        if (target == OrderStatus.DELIVERED) {
            order.setDeliveredAt(TimeUtils.now());
        }
        if (target == OrderStatus.CANCELLED) {
            order.setCancelledAt(TimeUtils.now());
        }
        orderRepository.flush();
        auditService.record(AuditAction.ORDER_STATUS_CHANGED, "Order", String.valueOf(order.getId()),
                order.getOrderNumber() + " passou a " + target.label(), ip, actor);
        return OrderResponse.from(order, isOverdue(order, settings));
    }

    @Transactional
    public OrderResponse addPayment(Long id, PaymentRequest request, UserPrincipal actor, String ip) {
        Order order = find(id);
        assertVersion(order, request.version());
        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new BusinessException("Não é possível registar pagamentos numa encomenda cancelada.");
        }
        BigDecimal amount = MoneyUtils.money(request.amount());
        BigDecimal remaining = MoneyUtils.money(order.getTotal().subtract(order.getAmountPaid()));
        if (remaining.signum() <= 0) {
            throw new BusinessException("A encomenda já se encontra paga.");
        }
        AppUser user = userRepository.getReferenceById(actor.getId());
        if (amount.compareTo(remaining) > 0) {
            BigDecimal excess = MoneyUtils.money(amount.subtract(remaining));
            addTransaction(order, amount, request.method(), TransactionType.PAYMENT, TextUtils.blankToNull(request.notes()), user);
            addTransaction(order, excess, request.method(), TransactionType.REFUND, "Troco de pagamento em excesso.", user);
            order.setAmountPaid(order.getTotal());
            order.setPaymentStatus(PaymentStatus.PAID);
            auditService.record(AuditAction.PAYMENT_RECORDED, "Order", String.valueOf(order.getId()),
                    order.getOrderNumber() + " pagamento " + MoneyUtils.euro(amount), ip, actor);
            auditService.record(AuditAction.REFUND_RECORDED, "Order", String.valueOf(order.getId()),
                    order.getOrderNumber() + " troco " + MoneyUtils.euro(excess), ip, actor);
        } else {
            addTransaction(order, amount, request.method(), TransactionType.PAYMENT, TextUtils.blankToNull(request.notes()), user);
            BigDecimal net = MoneyUtils.money(order.getAmountPaid().add(amount));
            order.setAmountPaid(net);
            order.setPaymentStatus(PaymentStatus.fromAmounts(order.getTotal(), net));
            auditService.record(AuditAction.PAYMENT_RECORDED, "Order", String.valueOf(order.getId()),
                    order.getOrderNumber() + " pagamento " + MoneyUtils.euro(amount), ip, actor);
        }
        orderRepository.flush();
        BusinessSettings settings = settingsService.getEntity();
        return OrderResponse.from(order, isOverdue(order, settings));
    }

    @Transactional
    public OrderResponse refund(Long id, RefundRequest request, UserPrincipal actor, String ip) {
        Order order = find(id);
        assertVersion(order, request.version());
        BigDecimal amount = MoneyUtils.money(request.amount());
        if (amount.compareTo(order.getAmountPaid()) > 0) {
            throw new BusinessException("O reembolso não pode exceder o valor pago (" + MoneyUtils.euro(order.getAmountPaid()) + ").");
        }
        AppUser user = userRepository.getReferenceById(actor.getId());
        String notes = TextUtils.blankToNull(request.notes());
        addTransaction(order, amount, request.method(), TransactionType.REFUND,
                notes == null ? "Reembolso" : notes, user);
        BigDecimal net = MoneyUtils.money(order.getAmountPaid().subtract(amount));
        order.setAmountPaid(net);
        order.setPaymentStatus(PaymentStatus.fromAmounts(order.getTotal(), net));
        orderRepository.flush();
        auditService.record(AuditAction.REFUND_RECORDED, "Order", String.valueOf(order.getId()),
                order.getOrderNumber() + " reembolso " + MoneyUtils.euro(amount), ip, actor);
        BusinessSettings settings = settingsService.getEntity();
        return OrderResponse.from(order, isOverdue(order, settings));
    }

    private void applyHeader(Order order, Long customerId, String customerName, String customerPhone,
                             LocalDateTime pickupAt, String notes) {
        if (customerId != null) {
            Customer customer = customerRepository.findById(customerId)
                    .orElseThrow(() -> new NotFoundException("Cliente não encontrado."));
            if (!customer.isActive()) {
                throw new BusinessException("O cliente está inativo.");
            }
            order.setCustomer(customer);
            order.setCustomerName(customer.getName());
            order.setCustomerPhone(customer.getPhone());
        } else {
            order.setCustomer(null);
            String walkIn = TextUtils.blankToNull(customerName);
            order.setCustomerName(walkIn == null ? "Cliente de balcão" : walkIn);
            order.setCustomerPhone(TextUtils.blankToNull(customerPhone));
        }
        order.setPickupAt(pickupAt);
        order.setNotes(TextUtils.blankToNull(notes));
    }

    private void replaceItems(Order order, List<OrderItemRequest> requests) {
        order.getItems().clear();
        int position = 1;
        for (OrderItemRequest request : requests) {
            Product product = productRepository.findById(request.productId())
                    .orElseThrow(() -> new NotFoundException("Produto não encontrado."));
            if (!product.isActive()) {
                throw new BusinessException("O produto \"" + product.getName() + "\" está inativo.");
            }
            LineQuote quote = pricingService.quote(
                    product.getPricingType(),
                    product.getUnitPrice(),
                    product.getPricePerKg(),
                    product.getHybridThreshold(),
                    request.quantity(),
                    request.weightKg());
            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setProduct(product);
            item.setPosition(position++);
            item.setProductName(product.getName());
            item.setCategory(product.getCategory());
            item.setPricingType(product.getPricingType());
            item.setQuantity(quote.quantity());
            item.setWeightKg(quote.weightKg());
            item.setUnitPrice(quote.unitPrice());
            item.setPricePerKg(quote.pricePerKg());
            item.setLineTotal(quote.lineTotal());
            item.setNotes(TextUtils.blankToNull(request.notes()));
            order.getItems().add(item);
        }
    }

    private void applyTotals(Order order, BusinessSettings settings) {
        BigDecimal subtotal = MoneyUtils.ZERO;
        for (OrderItem item : order.getItems()) {
            subtotal = subtotal.add(item.getLineTotal());
        }
        subtotal = MoneyUtils.money(subtotal);
        order.setSubtotal(subtotal);
        order.setTotal(subtotal);
        DepositQuote deposit = pricingService.calculateDeposit(
                subtotal, settings.getDepositThreshold(), settings.getDepositPercentage());
        order.setDepositRequired(deposit.required());
        order.setDepositAmount(deposit.amount());
        if (order.getAmountPaid() == null) {
            order.setAmountPaid(MoneyUtils.ZERO);
        }
        order.setPaymentStatus(PaymentStatus.fromAmounts(order.getTotal(), order.getAmountPaid()));
    }

    private void settleOverpayment(Order order, UserPrincipal actor, String note) {
        if (order.getAmountPaid().compareTo(order.getTotal()) > 0) {
            BigDecimal excess = MoneyUtils.money(order.getAmountPaid().subtract(order.getTotal()));
            AppUser user = userRepository.getReferenceById(actor.getId());
            addTransaction(order, excess, PaymentMethod.OTHER, TransactionType.REFUND, note, user);
            order.setAmountPaid(order.getTotal());
            order.setPaymentStatus(PaymentStatus.PAID);
            auditService.record(AuditAction.REFUND_RECORDED, "Order", String.valueOf(order.getId()),
                    order.getOrderNumber() + " reembolso de excesso " + MoneyUtils.euro(excess), null, actor);
        } else {
            order.setPaymentStatus(PaymentStatus.fromAmounts(order.getTotal(), order.getAmountPaid()));
        }
    }

    private void addTransaction(Order order, BigDecimal amount, PaymentMethod method, TransactionType type, String notes, AppUser user) {
        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setAmount(MoneyUtils.money(amount));
        payment.setMethod(method);
        payment.setTransactionType(type);
        payment.setNotes(notes);
        payment.setCreatedBy(user);
        order.getPayments().add(payment);
    }

    private void requireDeposit(Order order) {
        if (order.isDepositRequired() && order.getAmountPaid().compareTo(order.getDepositAmount()) < 0) {
            throw new BusinessException("É necessário liquidar o sinal de " + MoneyUtils.euro(order.getDepositAmount())
                    + " antes de avançar a encomenda.");
        }
    }

    private void assertVersion(Order order, Long version) {
        if (version == null || order.getVersion() == null || order.getVersion().longValue() != version) {
            throw new ConflictException("A encomenda foi alterada por outro utilizador. Atualize os dados e tente novamente.");
        }
    }

    private boolean isOverdue(Order order, BusinessSettings settings) {
        return TimeUtils.isOverdue(order.getPickupAt(), settings.getOverdueMinutes(), order.getStatus(), TimeUtils.now());
    }

    private Order find(Long id) {
        return orderRepository.findById(id).orElseThrow(() -> new NotFoundException("Encomenda não encontrada."));
    }
}
