package com.flowforge.project;

import java.util.List;
import java.util.Optional;
import org.springframework.data.repository.Repository;

interface ProjectRepository extends Repository<Project, String> {

    Project save(Project project);

    Optional<Project> findById(String id);

    List<Project> findAllByOrderByUpdatedAtDescNameAsc();
}
