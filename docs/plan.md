# Plan

Milestones are built one at a time, and each starts when the owner says so.

| Milestone | Contents | Status |
| --- | --- | --- |
| 1 | Desktop foundation | Built |
| 2 | API client | Built |
| 3 | Visual workflow builder, and the mobile network inspector | Built. Part B is not tried on an Android device yet |
| 4 | Execution engine and history | Built |
| 5 | Stateful mock servers | Planned |
| 6 | AI integration | Planned |
| 7 | UI playground | Built, a first version |
| 8 | Release | Planned |

## Milestone 3, part A: visual workflow builder

Built, as described in the original brief. Running workflows, with the panel for logs and responses, is milestone 4.

## Milestone 4: execution engine and history

Built. Workflows run in the backend, step by step, and each run is kept with what every step did. Requests sent from
the API client are kept with their responses. Both are shown in History. Runs go one step at a time: steps that could run
at the same time do not yet.

## AI assistants

Not in the original plan. Built: an MCP server, so Claude and other assistants can build, send and run what people do
in Reqo, without seeing secrets. Next could come: letting an assistant read a run as it goes, and asking before changes.

## Milestone 7: UI playground

A first version is built: a React component written beside its live preview, fed with a sample, your own JSON or a
response from History. Not yet: saving several playgrounds, sharing them, or using components from a library.

## Milestone 3, part B: mobile network inspector

Built, except for pairing by QR code, which needs an Android component in the library, and so the Android SDK. Until then
the pairing code is copied into the app. Phones are found by UDP broadcast instead of mDNS, as that needs no Android
component. An app is not tied to one computer: testers share its code and connect by a click or by the phone's IP.

Checked on the desktop with a real OkHttp app, HTTPS and a pinned certificate. Still to check on a phone or emulator: USB,
Wi-Fi, and that a release build contains the empty version only.

See the HTTP and HTTPS traffic of your own Android app in Reqo, without a proxy or certificates to install.

**On the phone:** a small Android library for debug builds. It is an OkHttp interceptor, which also covers Retrofit. It
runs inside the app, so it sees HTTPS requests and responses as plain data, also when the app pins certificates. It sends
them as JSON over a WebSocket. Release builds use a no-op version with the same API, so nothing is ever captured there.

**On the desktop:** a live list of captured calls with their request and response. A captured call can be opened as a
normal request, then edited, sent again and saved.

**Connection, in the order to build it:**

1. USB, with `adb reverse`. Nothing is opened to the network.
2. Wi-Fi, paired by a QR code.
3. Wi-Fi, found automatically. Discovery only finds the phone. It does not replace pairing.

**Security:**

- The Spring Boot API stays on `127.0.0.1`. Wi-Fi capture uses a separate listener that only accepts captured traffic.
  It is off by default and runs only while capture is on.
- Over Wi-Fi both are needed: `wss://` so others cannot read the traffic, and a pairing token so others cannot send any.
  Both sides prove that they know the code. See the architecture document.
- Captured traffic holds real tokens and personal data. It stays in memory unless saved, with limits on body size and
  number of calls. Credentials are hidden by default, and encrypted when a call is saved.

**Acceptance criteria:**

- A sample app's HTTPS calls show up live, over USB and over Wi-Fi.
- It works with an app that pins certificates.
- The app behaves the same when Reqo is closed or the connection drops.
- A device without the pairing token is refused.
- A release build contains the no-op version only.

**Limits:** it sees only apps that include the library, and only their OkHttp traffic.

**Needed to build it:** the Android SDK, and a phone or emulator to test with.

**Later:** Ktor, WebView, and iOS with a `URLProtocol` hook.
