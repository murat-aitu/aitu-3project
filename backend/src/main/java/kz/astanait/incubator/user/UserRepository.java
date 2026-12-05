package kz.astanait.incubator.user;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByExternalId(String externalId);

    /** Демо-вход по роли: первый пользователь роли (u-student-1 раньше u-student-2). */
    Optional<User> findFirstByRoleOrderByExternalIdAsc(Role role);
}
