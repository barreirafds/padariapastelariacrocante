package pt.pastelariacrocante.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import pt.pastelariacrocante.entity.Customer;

import java.util.List;

public interface CustomerRepository extends JpaRepository<Customer, Long>, JpaSpecificationExecutor<Customer> {

    boolean existsByNif(String nif);

    boolean existsByNifAndIdNot(String nif, Long id);

    List<Customer> findAllByOrderByNameAsc();
}
