package com.reqo.execution;

import java.util.List;
import java.util.Map;

/** What a finished run keeps of its steps. */
record StoredRun(List<StepResult> steps, Map<String, String> variables) {}
