package pt.pastelariacrocante.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pt.pastelariacrocante.entity.Payment;

import java.time.LocalDateTime;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    @Query("""
            select p from Payment p
            where p.createdAt >= :start and p.createdAt < :end
            """)
    List<Payment> findCreatedBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
