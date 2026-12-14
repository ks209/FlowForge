package com.flowforge.project;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.flowforge.common.error.NotFoundException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class ProjectServiceTest {

    private final ProjectRepository repository = mock(ProjectRepository.class);
    private final Clock clock = Clock.fixed(Instant.parse("2026-01-02T03:04:05.123Z"), ZoneOffset.UTC);
    private final ProjectService service = new ProjectService(repository, clock);

    @Test
    void createTrimsText() {
        when(repository.save(any())).thenAnswer(call -> call.getArgument(0));

        ProjectResponse created = service.create(new CreateProjectRequest("  Orders  ", null));

        assertThat(created.name()).isEqualTo("Orders");
        assertThat(created.description()).isEmpty();
        assertThat(created.createdAt()).isEqualTo("2026-01-02T03:04:05.123Z");
        assertThat(created.updatedAt()).isEqualTo(created.createdAt());
    }

    @Test
    void getFailsForUnknownProject() {
        when(repository.findById("nope")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.get("nope"))
                .isInstanceOf(NotFoundException.class)
                .hasMessageContaining("nope");
    }
}
