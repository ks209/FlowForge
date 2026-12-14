package com.flowforge.storage;

import com.flowforge.common.FlowForgeProperties;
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

    static final String DATABASE_FILE = "flowforge.db";

    @Bean
    HikariDataSource dataSource(FlowForgeProperties properties) throws IOException {
        Path dataDir = Files.createDirectories(properties.dataDir().toAbsolutePath());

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
        pool.setPoolName("flowforge-sqlite");
        pool.setDataSource(sqlite);
        pool.setMaximumPoolSize(4);
        return pool;
    }
}
