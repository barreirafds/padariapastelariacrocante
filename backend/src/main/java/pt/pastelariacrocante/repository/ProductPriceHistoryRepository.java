package pt.pastelariacrocante.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pt.pastelariacrocante.entity.ProductPriceHistory;

import java.util.List;

public interface ProductPriceHistoryRepository extends JpaRepository<ProductPriceHistory, Long> {

    List<ProductPriceHistory> findByProduct_IdOrderByChangedAtDescIdDesc(Long productId);
}
