package com.flowforge.common.variables;

public class CircularVariableException extends RuntimeException {

    public CircularVariableException(String name) {
        super("The variable " + name + " refers to itself.");
    }
}
