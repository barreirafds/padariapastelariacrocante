package pt.pastelariacrocante.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pt.pastelariacrocante.dto.CreateUserRequest;
import pt.pastelariacrocante.dto.PageResponse;
import pt.pastelariacrocante.dto.ResetPasswordRequest;
import pt.pastelariacrocante.dto.UpdateUserRequest;
import pt.pastelariacrocante.dto.UserResponse;
import pt.pastelariacrocante.security.SecurityUtils;
import pt.pastelariacrocante.service.UserService;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMINISTRATOR')")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public PageResponse<UserResponse> list(@PageableDefault(size = 20, sort = "username", direction = Sort.Direction.ASC) Pageable pageable) {
        return userService.list(pageable);
    }

    @GetMapping("/{id}")
    public UserResponse get(@PathVariable Long id) {
        return userService.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse create(@Valid @RequestBody CreateUserRequest request, HttpServletRequest httpRequest) {
        return userService.create(request, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }

    @PutMapping("/{id}")
    public UserResponse update(@PathVariable Long id, @Valid @RequestBody UpdateUserRequest request, HttpServletRequest httpRequest) {
        return userService.update(id, request, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }

    @PostMapping("/{id}/activate")
    public UserResponse activate(@PathVariable Long id, HttpServletRequest httpRequest) {
        return userService.activate(id, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }

    @PostMapping("/{id}/deactivate")
    public UserResponse deactivate(@PathVariable Long id, HttpServletRequest httpRequest) {
        return userService.deactivate(id, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }

    @PostMapping("/{id}/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(@PathVariable Long id, @Valid @RequestBody ResetPasswordRequest request, HttpServletRequest httpRequest) {
        userService.resetPassword(id, request, SecurityUtils.requireUser(), SecurityUtils.clientIp(httpRequest));
    }
}
