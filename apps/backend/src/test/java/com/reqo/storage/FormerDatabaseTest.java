package com.reqo.storage;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class FormerDatabaseTest {

    @TempDir
    Path dir;

    @Test
    void movesTheDatabaseOfTheFormerNameWithItsLog() throws Exception {
        Files.writeString(dir.resolve("flowforge.db"), "data");
        Files.writeString(dir.resolve("flowforge.db-wal"), "log");

        DataSourceConfig.moveFormerDatabase(dir);

        assertThat(dir.resolve("reqo.db")).hasContent("data");
        assertThat(dir.resolve("reqo.db-wal")).hasContent("log");
        assertThat(dir.resolve("flowforge.db")).doesNotExist();
    }

    @Test
    void leavesBothAloneWhenTheNewOneExists() throws Exception {
        Files.writeString(dir.resolve("flowforge.db"), "old");
        Files.writeString(dir.resolve("reqo.db"), "new");

        DataSourceConfig.moveFormerDatabase(dir);

        assertThat(dir.resolve("reqo.db")).hasContent("new");
        assertThat(dir.resolve("flowforge.db")).hasContent("old");
    }
}
