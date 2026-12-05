package kz.astanait.incubator.auth;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Ролевая модель на уровне URL. Владение проектом проверяют сервисы (403).
 *
 * <p>Как заменить демо-вход на OIDC MyDU без переписывания контроллеров:
 * <ol>
 *   <li>задать spring.security.oauth2.resourceserver.jwt.issuer-uri (или jwk-set-uri) MyDU;</li>
 *   <li>удалить JwtConfig, JwtService и DemoAuthController (или оставить только в профиле dev);</li>
 *   <li>UserAuthenticationConverter уже ищет пользователя по sub как по external_id; добавить в него
 *       создание студента при первом входе из claims MyDU (ФИО, почта, школа, курс).</li>
 * </ol>
 * Контроллеры и сервисы получают пользователя только через CurrentUser и не меняются.
 */
@Configuration
public class SecurityConfig {

    private static final String[] PUBLIC_DOCS = {
            "/actuator/health", "/actuator/health/**",
            "/v3/api-docs", "/v3/api-docs/**", "/v3/api-docs.yaml",
            "/swagger-ui/**", "/swagger-ui.html", "/error"
    };

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http,
                                                   UserAuthenticationConverter userConverter,
                                                   ProblemSecurityHandlers problemHandlers) throws Exception {
        http
                // Токен в заголовке Authorization, cookie-сессий нет, поэтому CSRF не нужен.
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(PUBLIC_DOCS).permitAll()
                        // Демо-вход и список демо-пользователей существуют только в профилях dev/demo.
                        .requestMatchers(HttpMethod.POST, "/api/v1/auth/demo-login").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/users").permitAll()
                        // Ментор и эксперт.
                        .requestMatchers("/api/v1/mentor/**").hasAnyRole("MENTOR", "EXPERT")
                        .requestMatchers(HttpMethod.POST, "/api/v1/projects/*/comments",
                                "/api/v1/projects/*/expert-review").hasAnyRole("MENTOR", "EXPERT")
                        // Студент: свои проекты, оценка и питч (владение проверяет сервис).
                        .requestMatchers(HttpMethod.POST, "/api/v1/projects", "/api/v1/projects/*/evaluations",
                                "/api/v1/projects/*/pitch").hasRole("STUDENT")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/projects/*").hasRole("STUDENT")
                        // Руководство, коммерциализация, администратор.
                        .requestMatchers("/api/v1/analytics/**").hasAnyRole("MANAGEMENT", "COMMERCIALIZATION", "ADMIN")
                        // Остальное (чтение проектов, витрина, /me): любой вошедший; детали проверяют сервисы.
                        .requestMatchers("/api/v1/**").authenticated()
                        .anyRequest().denyAll())
                .oauth2ResourceServer(oauth -> oauth
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(userConverter))
                        .authenticationEntryPoint(problemHandlers)
                        .accessDeniedHandler(problemHandlers))
                .exceptionHandling(e -> e
                        .authenticationEntryPoint(problemHandlers)
                        .accessDeniedHandler(problemHandlers));
        return http.build();
    }
}
