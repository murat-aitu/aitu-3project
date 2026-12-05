package kz.astanait.incubator.common;

import java.io.IOException;
import java.io.InputStream;

import com.fasterxml.jackson.databind.ObjectMapper;
import kz.astanait.incubator.user.Role;
import kz.astanait.incubator.user.User;
import kz.astanait.incubator.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Заполняет базу демо-данными из resources/demo/demo-data.json (перенос web/src/mocks/data.ts).
 * Идемпотентен: каждая запись вставляется, только если записи с её фиксированным UUID ещё нет.
 */
@Component
@Profile({"dev", "demo"})
public class DemoDataLoader implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataLoader.class);
    private static final String RESOURCE = "demo/demo-data.json";

    private final ObjectMapper objectMapper;
    private final TransactionTemplate tx;
    private final UserRepository users;

    public DemoDataLoader(ObjectMapper objectMapper, TransactionTemplate tx, UserRepository users) {
        this.objectMapper = objectMapper;
        this.tx = tx;
        this.users = users;
    }

    @Override
    public void run(ApplicationArguments args) {
        DemoData data = read();
        tx.executeWithoutResult(status -> {
            int created = loadUsers(data);
            log.info("Демо-данные: добавлено пользователей {}", created);
        });
    }

    private DemoData read() {
        try (InputStream in = new ClassPathResource(RESOURCE).getInputStream()) {
            return objectMapper.readValue(in, DemoData.class);
        } catch (IOException e) {
            throw new IllegalStateException("Не удалось прочитать " + RESOURCE, e);
        }
    }

    private int loadUsers(DemoData data) {
        int created = 0;
        for (DemoData.DemoUser u : data.users()) {
            var id = data.uuid(u.id());
            if (users.existsById(id)) {
                continue;
            }
            users.save(new User(id, u.id(), u.fullName(), u.email(), Role.valueOf(u.role()), u.school(), u.course(),
                    Times.now()));
            created++;
        }
        return created;
    }
}
