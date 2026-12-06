package pt.pastelariacrocante.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import pt.pastelariacrocante.dto.PrepareProductionRequest;
import pt.pastelariacrocante.dto.ProductionProgressResponse;
import pt.pastelariacrocante.dto.ProductionResponse;
import pt.pastelariacrocante.security.SecurityUtils;
import pt.pastelariacrocante.service.ProductionService;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/production")
public class ProductionController {

    private final ProductionService productionService;

    public ProductionController(ProductionService productionService) {
        this.productionService = productionService;
    }

    @GetMapping
    public ProductionResponse plan(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return productionService.plan(date);
    }

    @PostMapping("/items/{orderItemId}/prepare")
    public ProductionProgressResponse prepare(@PathVariable Long orderItemId,
                                               @Valid @RequestBody PrepareProductionRequest request,
                                               HttpServletRequest httpRequest) {
        return productionService.prepare(orderItemId, request, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }
}
