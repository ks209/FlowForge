package com.reqo.execution;

public enum RunStatus {
    RUNNING, PASSED, FAILED, CANCELLED,
    /** Reqo closed while it ran. */
    INTERRUPTED
}
