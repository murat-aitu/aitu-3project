package kz.astanait.incubator.user;

import java.util.List;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import kz.astanait.incubator.user.dto.UserResponse;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Список демо-пользователей для экрана входа. Есть только в профилях dev и demo, без авторизации. */
@RestController
@RequestMapping("/api/v1")
@Profile({"dev", "demo"})
@Tag(name = "Вход (демо)")
public class DemoUserController {

    private final UserService userService;

    public DemoUserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/users")
    @SecurityRequirements
    @Operation(operationId = "listDemoUsers", summary = "Демо-пользователи для выбора на экране входа (только dev/demo)")
    public List<UserResponse> listDemoUsers() {
        return userService.listDemoUsers();
    }
}
