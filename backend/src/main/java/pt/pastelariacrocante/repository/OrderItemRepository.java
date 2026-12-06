package pt.pastelariacrocante.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pt.pastelariacrocante.entity.OrderItem;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {
}
