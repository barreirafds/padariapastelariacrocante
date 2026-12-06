package pt.pastelariacrocante.service;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import pt.pastelariacrocante.entity.BusinessSettings;
import pt.pastelariacrocante.entity.OrderSequence;
import pt.pastelariacrocante.exception.BusinessException;
import pt.pastelariacrocante.repository.OrderSequenceRepository;

import java.util.Locale;

@Service
public class OrderNumberService {

    private final OrderSequenceRepository repository;
    private final SettingsService settingsService;
    private final TransactionTemplate requiresNew;

    public OrderNumberService(OrderSequenceRepository repository,
                              SettingsService settingsService,
                              PlatformTransactionManager transactionManager) {
        this.repository = repository;
        this.settingsService = settingsService;
        this.requiresNew = new TransactionTemplate(transactionManager);
        this.requiresNew.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public String nextOrderNumber(int year) {
        String prefix = settingsService.getEntity().effectiveOrderPrefix();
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

    private String allocate(int year, String prefix) {
        if (repository.lockByYear(year).isEmpty()) {
            OrderSequence created = new OrderSequence();
            created.setYear(year);
            created.setLastNumber(0);
            repository.saveAndFlush(created);
        }
        // Increment in the database so a lost row lock cannot write a stale counter.
        if (repository.increment(year) != 1) {
            throw new DataIntegrityViolationException("Sequência de encomendas em falta.");
        }
        Integer next = repository.readLastNumber(year);
        if (next == null) {
            throw new DataIntegrityViolationException("Sequência de encomendas em falta.");
        }
        String resolved = prefix == null || prefix.isBlank() ? BusinessSettings.DEFAULT_ORDER_PREFIX : prefix;
        return String.format(Locale.ROOT, "%s-%d-%06d", resolved, year, next);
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
