package com.flowforge.capture;

/**
 * A running app on a phone.
 *
 * @param id      made by the app each time it starts
 * @param address null for an app that is connected over USB
 */
record Phone(String id, String name, String address, boolean connected) {}
