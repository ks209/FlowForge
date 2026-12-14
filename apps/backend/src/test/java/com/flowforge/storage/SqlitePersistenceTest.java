package com.flowforge.storage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.flowforge.FlowForgeApplication;
import com.flowforge.project.CreateProjectRequest;
import com.flowforge.project.ProjectResponse;
import com.flowforge.project.ProjectService;
import com.flowforge.support.ApiTest;
import java.nio.file.Path;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.CleanupMode;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;

/** Starts and stops the real application against a real database file. */
class SqlitePersistenceTest {

    // Logback keeps the log file open after the context closes, which blocks deletion on Windows.
    @TempDir(cleanup = CleanupMode.NEVER)
    Path dataDir;

    @Test
    void projectsSurviveRestart() {
        ProjectResponse created;
        try (ConfigurableApplicationContext first = start()) {
            created = first.getBean(ProjectService.class).create(new CreateProjectRequest("Durable", "kept"));
        }
        assertThat(dataDir.resolve(DataSourceConfig.DATABASE_FILE)).isRegularFile();

        try (ConfigurableApplicationContext second = start()) {
            assertThat(second.getBean(ProjectService.class).list()).containsExactly(created);
        }
    }

    @Test
    void enablesWalAndForeignKeys() {
        try (ConfigurableApplicationContext context = start()) {
            JdbcTemplate jdbc = context.getBean(JdbcTemplate.class);
            assertThat(jdbc.queryForObject("PRAGMA journal_mode", String.class)).isEqualToIgnoringCase("wal");
            assertThat(jdbc.queryForObject("PRAGMA foreign_keys", Integer.class)).isEqualTo(1);
        }
    }

    @Test
    void concurrentWritesDoNotFailWithBusyErrors() {
        try (ConfigurableApplicationContext context = start();
                ExecutorService executor = Executors.newFixedThreadPool(8)) {
            ProjectService service = context.getBean(ProjectService.class);
            CompletableFuture<?>[] writes = IntStream.range(0, 60)
                    .mapToObj(i -> CompletableFuture.runAsync(
                            () -> service.create(new CreateProjectRequest("P" + i, "")), executor))
                    .toArray(CompletableFuture[]::new);
            CompletableFuture.allOf(writes).join();
            assertThat(service.list()).hasSize(60);
        }
    }

    @Test
    void refusesToStartWithoutToken() {
        assertThatThrownBy(() -> SpringApplication.run(FlowForgeApplication.class,
                "--flowforge.data-dir=" + dataDir)).hasStackTraceContaining("authToken");
    }

    private ConfigurableApplicationContext start() {
        return SpringApplication.run(FlowForgeApplication.class,
                "--flowforge.data-dir=" + dataDir,
                "--flowforge.auth-token=" + ApiTest.TOKEN,
                "--flowforge.encryption-key=" + ApiTest.ENCRYPTION_KEY);
    }
}
