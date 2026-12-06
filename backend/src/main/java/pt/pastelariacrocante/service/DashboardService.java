package pt.pastelariacrocante.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.pastelariacrocante.dto.DashboardResponse;
import pt.pastelariacrocante.dto.DashboardResponse.Financials;
import pt.pastelariacrocante.entity.BusinessSettings;
import pt.pastelariacrocante.entity.OrderStatus;
import pt.pastelariacrocante.entity.Payment;
import pt.pastelariacrocante.entity.Role;
import pt.pastelariacrocante.entity.TransactionType;
import pt.pastelariacrocante.repository.OrderRepository;
import pt.pastelariacrocante.repository.PaymentRepository;
import pt.pastelariacrocante.security.UserPrincipal;
import pt.pastelariacrocante.util.MoneyUtils;
import pt.pastelariacrocante.util.TimeUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.EnumMap;
import java.util.Map;

@Service
public class DashboardService {

    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final SettingsService settingsService;

    public DashboardService(OrderRepository orderRepository,
                            PaymentRepository paymentRepository,
                            SettingsService settingsService) {
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.settingsService = settingsService;
    }

    @Transactional(readOnly = true)
    public DashboardResponse dashboard(UserPrincipal actor) {
        BusinessSettings settings = settingsService.getEntity();
        LocalDate today = TimeUtils.today();
        LocalDateTime start = today.atStartOfDay();
        LocalDateTime end = today.plusDays(1).atStartOfDay();
        Map<OrderStatus, Long> open = new EnumMap<>(OrderStatus.class);
        open.put(OrderStatus.PENDING, 0L);
        open.put(OrderStatus.IN_PREPARATION, 0L);
        open.put(OrderStatus.READY, 0L);
        for (Object[] row : orderRepository.countOpenByStatus()) {
            open.put((OrderStatus) row[0], (Long) row[1]);
        }
        Financials financials = null;
        if (actor.getRole() == Role.ADMINISTRATOR) {
            BigDecimal collected = MoneyUtils.ZERO;
            for (Payment payment : paymentRepository.findCreatedBetween(start, end)) {
                if (payment.getTransactionType() == TransactionType.PAYMENT) {
                    collected = collected.add(payment.getAmount());
                } else {
                    collected = collected.subtract(payment.getAmount());
                }
            }
            financials = new Financials(
                    MoneyUtils.money(orderRepository.sumRevenue(start, end)),
                    MoneyUtils.money(collected),
                    MoneyUtils.money(orderRepository.sumOutstanding())
            );
        }
        return new DashboardResponse(
                TimeUtils.now(),
                today,
                orderRepository.countByCreatedAtGreaterThanEqualAndCreatedAtLessThan(start, end),
                orderRepository.countPickups(start, end),
                orderRepository.countByDeliveredAtGreaterThanEqualAndDeliveredAtLessThan(start, end),
                orderRepository.countByCancelledAtGreaterThanEqualAndCancelledAtLessThan(start, end),
                open,
                orderRepository.countOverdue(TimeUtils.now().minusMinutes(settings.getOverdueMinutes())),
                orderRepository.countDepositPending(),
                financials
        );
    }
}
