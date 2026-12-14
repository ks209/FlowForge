# FlowForge Inspector

Shows the HTTP and HTTPS calls of your own Android app in FlowForge. It is an OkHttp interceptor, so it also covers
Retrofit, and it sees plain data even when the app pins certificates. Android 5 and newer, OkHttp 4 and 5.

| Folder | What it is |
|---|---|
| `okhttp` | The library for debug builds |
| `okhttp-noop` | The same API without any function, for release builds |
| `sample` | A small app for this computer, to try the inspector without a phone |

## Use it in an app

1. In the FlowForge folder, run `npm run build:inspector`. It puts both libraries in your local Maven repository.
2. In the app's `settings.gradle.kts`, add `mavenLocal()` to the repositories.
3. In FlowForge, open **Inspector** and press **Start capture**. It shows the lines to copy, with your pairing code.

Add the interceptor after any others, so that it sees what they add. The code works like a password: read it from
`local.properties` rather than committing it. It stays valid until you make a new one in FlowForge.

## Give it to testers

Build the **debug** APK once, and give testers that APK and the code. A release APK captures nothing. Each tester:

1. Opens **Inspector** in FlowForge, ticks **Wi-Fi** and presses **Start capture**.
2. Pastes the code under **App code**, once.
3. Opens the app on a phone in the same network, and presses **Connect** beside it or types the phone's IP address.

A phone sends its calls to one computer at a time. It moves to another one when a tester there presses **Connect**. Anyone
with the code can do that, so make a new code, and a new APK, when someone should no longer have access.

## Try it without a phone

Start capture, copy the interceptor line, and pass the code in it to the sample app:

```
npm run inspector:sample -- "flowforge:1:…"
```

## Wi-Fi

- Some guest and office networks keep devices apart. Use USB there. If only broadcasts are blocked, the phone is not listed,
  but its IP address works.
- The phone connects to port 47321 of the computer.
- Windows must treat the network as private, and allow Java through its firewall.
- An app that targets Android 17 (API 37) or newer needs the local network permission. Declare it in the debug manifest and
  ask for it at runtime. Apps that target an older version must not ask for it:

```xml
<uses-permission android:name="android.permission.ACCESS_LOCAL_NETWORK" />
```

## How it behaves

- Bodies are copied while the app sends and reads them, never ahead of it. Streaming and large downloads work as before.
- A call appears once the app has read or closed its response.
- Only the first 256 KB of a body are shown. Binary and compressed bodies are not shown.
- Without FlowForge the app works as usual. The library keeps the latest calls, up to 4 million characters, and tries to
  connect again, at most every 10 seconds.
- It uses only classes that Android 5 has. The build checks that.

Not captured: traffic that does not use OkHttp, such as WebView, and the messages of WebSockets.
