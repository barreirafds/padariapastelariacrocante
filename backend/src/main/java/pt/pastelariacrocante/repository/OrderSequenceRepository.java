package pt.pastelariacrocante.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;
import pt.pastelariacrocante.entity.OrderSequence;

import java.util.Optional;

public interface OrderSequenceRepository extends JpaRepository<OrderSequence, Integer> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from OrderSequence s where s.year = :year")
    Optional<OrderSequence> lockByYear(@Param("year") int year);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("update OrderSequence s set s.lastNumber = s.lastNumber + 1 where s.year = :year")
    int increment(@Param("year") int year);

    @Query(value = "select last_number from order_sequences where sequence_year = :year", nativeQuery = true)
    Integer readLastNumber(@Param("year") int year);
}
