package pt.pastelariacrocante.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pt.pastelariacrocante.dto.DashboardResponse;
import pt.pastelariacrocante.security.SecurityUtils;
import pt.pastelariacrocante.service.DashboardService;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping
    public DashboardResponse dashboard() {
        return dashboardService.dashboard(SecurityUtils.requireUser());
    }
}
