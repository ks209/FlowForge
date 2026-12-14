package com.flowforge.environment;

import java.util.List;
import java.util.Optional;
import org.springframework.data.repository.Repository;

interface EnvironmentRepository extends Repository<Environment, String> {

    Environment save(Environment environment);

    Optional<Environment> findById(String id);

    List<Environment> findByProjectIdOrderByCreatedAtAscIdAsc(String projectId);

    void delete(Environment environment);
}
