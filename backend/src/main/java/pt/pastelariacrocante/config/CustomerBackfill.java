package pt.pastelariacrocante.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import pt.pastelariacrocante.entity.Customer;
import pt.pastelariacrocante.entity.Order;
import pt.pastelariacrocante.repository.CustomerRepository;
import pt.pastelariacrocante.repository.OrderRepository;
import pt.pastelariacrocante.util.PhoneUtils;
import pt.pastelariacrocante.util.TextUtils;

import java.util.List;

/**
 * Links historical walk-in orders (no customer_id) to customer rows by phone.
 */
@Component
public class CustomerBackfill implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(CustomerBackfill.class);

    private final OrderRepository orderRepository;
    private final CustomerRepository customerRepository;

    public CustomerBackfill(OrderRepository orderRepository, CustomerRepository customerRepository) {
        this.orderRepository = orderRepository;
        this.customerRepository = customerRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        List<Order> orphans = orderRepository.findAll().stream()
                .filter(order -> order.getCustomer() == null)
                .filter(order -> PhoneUtils.normalize(order.getCustomerPhone()) != null)
                .toList();
        if (orphans.isEmpty()) {
            return;
        }
        int linked = 0;
        for (Order order : orphans) {
            String phone = TextUtils.blankToNull(order.getCustomerPhone());
            String normalized = PhoneUtils.normalize(phone);
            if (normalized == null) {
                continue;
            }
            String name = TextUtils.blankToNull(order.getCustomerName());
            Customer customer = customerRepository.findFirstByPhoneNormalizedAndActiveTrueOrderByIdAsc(normalized)
                    .orElseGet(() -> {
                        Customer created = new Customer();
                        created.setName(name == null ? "Cliente de balcão" : name);
                        created.setPhone(phone);
                        created.setPhoneNormalized(normalized);
                        created.setActive(true);
                        return customerRepository.save(created);
                    });
            if (name != null && !name.equalsIgnoreCase(customer.getName())
                    && !"Cliente de balcão".equalsIgnoreCase(name)) {
                customer.setName(name);
            }
            order.setCustomer(customer);
            linked += 1;
        }
        log.info("Customer backfill linked {} walk-in orders", linked);
    }
}
