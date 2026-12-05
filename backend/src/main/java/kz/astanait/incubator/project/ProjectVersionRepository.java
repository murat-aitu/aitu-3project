package kz.astanait.incubator.project;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectVersionRepository extends JpaRepository<ProjectVersion, UUID> {

    Optional<ProjectVersion> findByProjectIdAndVersion(UUID projectId, int version);

    boolean existsByProjectIdAndVersion(UUID projectId, int version);

    List<ProjectVersion> findByProjectIdOrderByVersionAsc(UUID projectId);
}
