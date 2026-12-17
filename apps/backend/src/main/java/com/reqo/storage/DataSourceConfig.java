package com.reqo.storage;

import com.reqo.common.ReqoProperties;
import com.zaxxer.hikari.HikariDataSource;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.sqlite.SQLiteConfig;
import org.sqlite.SQLiteDataSource;

@Configuration
class DataSourceConfig {

    static final String DATABASE_FILE = "reqo.db";
    private static final String FORMER_DATABASE_FILE = "flowforge.db"; // from when the app was called FlowForge

    @Bean
    HikariDataSource dataSource(ReqoProperties properties) throws IOException {
        Path dataDir = Files.createDirectories(properties.dataDir().toAbsolutePath());
        moveFormerDatabase(dataDir);

        SQLiteConfig config = new SQLiteConfig();
        config.setJournalMode(SQLiteConfig.JournalMode.WAL);
        config.setSynchronous(SQLiteConfig.SynchronousMode.NORMAL);
        config.enforceForeignKeys(true);
        config.setBusyTimeout(5_000);
        // Take the write lock at BEGIN. A deferred transaction that upgrades from read to write
        // can fail with SQLITE_BUSY immediately, without honouring the busy timeout.
        config.setTransactionMode(SQLiteConfig.TransactionMode.IMMEDIATE);

        SQLiteDataSource sqlite = new SQLiteDataSource(config);
        sqlite.setUrl("jdbc:sqlite:" + dataDir.resolve(DATABASE_FILE));

        HikariDataSource pool = new HikariDataSource();
        pool.setPoolName("reqo-sqlite");
        pool.setDataSource(sqlite);
        pool.setMaximumPoolSize(4);
        return pool;
    }

    /** Renames the database of the former name, with its write-ahead log, unless there is one of the new name. */
    static void moveFormerDatabase(Path dataDir) throws IOException {
        Path database = dataDir.resolve(DATABASE_FILE);
        if (Files.exists(database) || !Files.exists(dataDir.resolve(FORMER_DATABASE_FILE))) {
            return;
        }
        for (String suffix : new String[] {"-wal", "-shm", ""}) { // the database last, as its presence ends this
            Path former = dataDir.resolve(FORMER_DATABASE_FILE + suffix);
            if (Files.exists(former)) {
                Files.move(former, dataDir.resolve(DATABASE_FILE + suffix));
            }
        }
    }
}
