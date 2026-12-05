package kz.astanait.incubator.auth;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import kz.astanait.incubator.auth.dto.DemoLoginRequest;
import kz.astanait.incubator.auth.dto.DemoLoginResponse;
import kz.astanait.incubator.user.User;
import kz.astanait.incubator.user.UserService;
import kz.astanait.incubator.user.dto.UserResponse;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Заглушка SSO MyDU: вход выбранным демо-пользователем. Есть только в профилях dev и demo. */
@RestController
@RequestMapping("/api/v1/auth")
@Profile({"dev", "demo"})
@Tag(name = "Вход (демо)")
public class DemoAuthController {

    private final UserService userService;
    private final JwtService jwtService;

    public DemoAuthController(UserService userService, JwtService jwtService) {
        this.userService = userService;
        this.jwtService = jwtService;
    }

    @PostMapping("/demo-login")
    @SecurityRequirements
    @Operation(operationId = "demoLogin", summary = "Вход демо-пользователем по роли или id (заглушка SSO, только dev/demo)")
    public DemoLoginResponse demoLogin(@RequestBody DemoLoginRequest request) {
        User user = userService.findDemoUser(request.role(), request.userId());
        return new DemoLoginResponse(jwtService.issue(user), UserResponse.from(user));
    }
}
