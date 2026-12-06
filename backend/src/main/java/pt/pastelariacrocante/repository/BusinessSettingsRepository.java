package pt.pastelariacrocante.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pt.pastelariacrocante.entity.BusinessSettings;

public interface BusinessSettingsRepository extends JpaRepository<BusinessSettings, Long> {
}
