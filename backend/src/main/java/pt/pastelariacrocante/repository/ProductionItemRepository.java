package pt.pastelariacrocante.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pt.pastelariacrocante.entity.ProductionItem;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ProductionItemRepository extends JpaRepository<ProductionItem, Long> {

    Optional<ProductionItem> findByOrderItem_Id(Long orderItemId);

    List<ProductionItem> findByOrderItem_IdIn(Collection<Long> orderItemIds);
}
