package pt.pastelariacrocante.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pt.pastelariacrocante.dto.SettingsRequest;
import pt.pastelariacrocante.dto.SettingsResponse;
import pt.pastelariacrocante.security.SecurityUtils;
import pt.pastelariacrocante.service.SettingsService;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {

    private final SettingsService settingsService;

    public SettingsController(SettingsService settingsService) {
        this.settingsService = settingsService;
    }

    @GetMapping
    public SettingsResponse get() {
        return settingsService.get();
    }

    @PutMapping
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public SettingsResponse update(@Valid @RequestBody SettingsRequest request, HttpServletRequest httpRequest) {
        return settingsService.update(request, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }
}
