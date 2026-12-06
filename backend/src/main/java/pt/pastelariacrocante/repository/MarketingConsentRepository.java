package pt.pastelariacrocante.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pt.pastelariacrocante.entity.MarketingChannel;
import pt.pastelariacrocante.entity.MarketingConsent;

import java.util.List;
import java.util.Optional;

public interface MarketingConsentRepository extends JpaRepository<MarketingConsent, Long> {

    List<MarketingConsent> findByCustomer_IdOrderByConsentDateDescIdDesc(Long customerId);

    List<MarketingConsent> findByCustomer_IdAndChannelAndRevokedAtIsNull(Long customerId, MarketingChannel channel);

    Optional<MarketingConsent> findByIdAndCustomer_Id(Long id, Long customerId);
}
