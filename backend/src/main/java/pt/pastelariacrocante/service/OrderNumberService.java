package pt.pastelariacrocante.service;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import pt.pastelariacrocante.entity.BusinessSettings;
import pt.pastelariacrocante.entity.OrderSequence;
import pt.pastelariacrocante.exception.BusinessException;
import pt.pastelariacrocante.repository.OrderRepository;
import pt.pastelariacrocante.repository.OrderSequenceRepository;

import java.util.Locale;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class OrderNumberService {

    private final OrderSequenceRepository repository;
    private final OrderRepository orderRepository;
    private final SettingsService settingsService;
    private final TransactionTemplate requiresNew;
    /** Serialises allocation per year inside one JVM (H2 tests / single-instance deploys). */
    private final ConcurrentHashMap<Integer, Object> yearLocks = new ConcurrentHashMap<>();

    public OrderNumberService(OrderSequenceRepository repository,
                              OrderRepository orderRepository,
                              SettingsService settingsService,
                              PlatformTransactionManager transactionManager) {
        this.repository = repository;
        this.orderRepository = orderRepository;
        this.settingsService = settingsService;
        this.requiresNew = new TransactionTemplate(transactionManager);
        this.requiresNew.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public void ensureAtLeast(int year, int number) {
        if (number <= 0) {
            return;
        }
        Object lock = yearLocks.computeIfAbsent(year, ignored -> new Object());
        synchronized (lock) {
            requiresNew.executeWithoutResult(status -> {
                OrderSequence sequence = repository.lockByYear(year).orElse(null);
                if (sequence == null) {
                    OrderSequence created = new OrderSequence();
                    created.setYear(year);
                    created.setLastNumber(number);
                    repository.saveAndFlush(created);
                    return;
                }
                if (sequence.getLastNumber() < number) {
                    sequence.setLastNumber(number);
                    repository.saveAndFlush(sequence);
                }
            });
        }
    }

    public String nextOrderNumber(int year) {
        String prefix = settingsService.getEntity().effectiveOrderPrefix();
        Object lock = yearLocks.computeIfAbsent(year, ignored -> new Object());
        synchronized (lock) {
            RuntimeException lastConflict = null;
            for (int attempt = 1; attempt <= 5; attempt++) {
                try {
                    String number = requiresNew.execute(status -> allocate(year, prefix));
                    if (number == null) {
                        throw new BusinessException("Não foi possível gerar o número da encomenda.");
                    }
                    return number;
                } catch (RuntimeException ex) {
                    if (!isConflict(ex) || attempt == 5) {
                        if (isConflict(ex)) {
                            throw new BusinessException("Não foi possível gerar o número da encomenda.");
                        }
                        throw ex;
                    }
                    lastConflict = ex;
                }
            }
            throw new BusinessException("Não foi possível gerar o número da encomenda."
                    + (lastConflict == null ? "" : ""));
        }
    }

    private String allocate(int year, String prefix) {
        OrderSequence sequence = repository.lockByYear(year).orElse(null);
        if (sequence == null) {
            OrderSequence created = new OrderSequence();
            created.setYear(year);
            created.setLastNumber(0);
            try {
                repository.saveAndFlush(created);
            } catch (DataIntegrityViolationException conflict) {
                // Another transaction inserted the year row first.
                throw conflict;
            }
            sequence = repository.lockByYear(year)
                    .orElseThrow(() -> new DataIntegrityViolationException("Sequência de encomendas em falta."));
        }
        String resolved = prefix == null || prefix.isBlank() ? BusinessSettings.DEFAULT_ORDER_PREFIX : prefix;
        int next = sequence.getLastNumber() + 1;
        String candidate = format(resolved, year, next);
        // Imported slips may already occupy a later number than the sequence.
        while (orderRepository.existsByOrderNumber(candidate)) {
            next++;
            candidate = format(resolved, year, next);
        }
        sequence.setLastNumber(next);
        repository.saveAndFlush(sequence);
        return candidate;
    }

    private static String format(String prefix, int year, int number) {
        return String.format(Locale.ROOT, "%s-%d-%06d", prefix, year, number);
    }

    private boolean isConflict(Throwable throwable) {
        Throwable current = throwable;
        while (current != null) {
            if (current instanceof DataIntegrityViolationException) {
                return true;
            }
            current = current.getCause();
        }
        return false;
    }
}
