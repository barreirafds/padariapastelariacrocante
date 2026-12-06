package pt.pastelariacrocante.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pt.pastelariacrocante.dto.CreateOrderRequest;
import pt.pastelariacrocante.dto.OrderResponse;
import pt.pastelariacrocante.dto.PageResponse;
import pt.pastelariacrocante.dto.PaymentRequest;
import pt.pastelariacrocante.dto.RefundRequest;
import pt.pastelariacrocante.dto.StatusChangeRequest;
import pt.pastelariacrocante.dto.UpdateOrderRequest;
import pt.pastelariacrocante.entity.OrderStatus;
import pt.pastelariacrocante.entity.PaymentStatus;
import pt.pastelariacrocante.security.SecurityUtils;
import pt.pastelariacrocante.service.OrderService;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping
    public PageResponse<OrderResponse> list(@RequestParam(required = false) OrderStatus status,
                                             @RequestParam(required = false) PaymentStatus paymentStatus,
                                             @RequestParam(required = false) Long customerId,
                                             @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                             @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                             @RequestParam(required = false) String q,
                                             @RequestParam(required = false) Boolean overdue,
                                             @PageableDefault(size = 20, sort = "pickupAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return orderService.list(status, paymentStatus, customerId, from, to, q, overdue, pageable);
    }

    @GetMapping("/{id}")
    public OrderResponse get(@PathVariable Long id) {
        return orderService.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse create(@Valid @RequestBody CreateOrderRequest request, HttpServletRequest httpRequest) {
        return orderService.create(request, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }

    @PutMapping("/{id}")
    public OrderResponse update(@PathVariable Long id, @Valid @RequestBody UpdateOrderRequest request, HttpServletRequest httpRequest) {
        return orderService.update(id, request, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }

    @PatchMapping("/{id}/status")
    public OrderResponse changeStatus(@PathVariable Long id, @Valid @RequestBody StatusChangeRequest request, HttpServletRequest httpRequest) {
        return orderService.changeStatus(id, request, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }

    @PostMapping("/{id}/payments")
    public OrderResponse pay(@PathVariable Long id, @Valid @RequestBody PaymentRequest request, HttpServletRequest httpRequest) {
        return orderService.addPayment(id, request, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }

    @PostMapping("/{id}/refunds")
    public OrderResponse refund(@PathVariable Long id, @Valid @RequestBody RefundRequest request, HttpServletRequest httpRequest) {
        return orderService.refund(id, request, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }
}
