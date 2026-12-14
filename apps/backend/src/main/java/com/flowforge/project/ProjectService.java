package com.flowforge.project;

import com.flowforge.common.error.NotFoundException;
import java.time.Clock;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProjectService {

    private final ProjectRepository projects;
    private final Clock clock;

    ProjectService(ProjectRepository projects, Clock clock) {
        this.projects = projects;
        this.clock = clock;
    }

    @Transactional
    public ProjectResponse create(CreateProjectRequest request) {
        return ProjectResponse.from(
                projects.save(new Project(request.name(), request.description(), clock.instant())));
    }

    @Transactional
    public List<ProjectResponse> list() {
        return projects.findAllByOrderByUpdatedAtDescNameAsc().stream().map(ProjectResponse::from).toList();
    }

    @Transactional
    public ProjectResponse get(String id) {
        return projects.findById(id).map(ProjectResponse::from)
                .orElseThrow(() -> new NotFoundException("Project", id));
    }
}
