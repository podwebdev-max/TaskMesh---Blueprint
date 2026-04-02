# TaskMesh Architecture Flow

This document explains the high-level product flow in plain language:

- what the user installs
- what lives in the web app
- how Anthropic fits in
- how local tools fit in
- why TaskMesh is the mediator

## Core idea

TaskMesh is the **control layer** between:

- the **user**
- the **web app**
- the **AI provider** (Anthropic for v1)
- the **local connector** running on the user's computer
- the **tools/resources** the user wants the assistant to access

The user should not have to manually connect all these pieces together.
TaskMesh is the product layer that:

- gives the user one clean UI
- manages authentication
- stores provider settings
- stores device/account relationships
- enforces permissions
- shows approvals and activity
- routes requests between the AI model and the user's device/tools

## Plain-English flow

### 1. User creates an account

The user signs up in the TaskMesh web app.

That account becomes the home for:

- their onboarding state
- their connected devices
- their Anthropic connection
- their future permissions and approvals
- their chat history and runs

### 2. User installs the TaskMesh connector on their computer

The connector is the small local program that runs in the background on the
user's computer.

Its job is:

- connect outward to TaskMesh
- identify the device
- report health / online status
- execute allowed local actions
- return results safely

This connector is **not** the main UI.
The web app remains the main product surface.

### 3. User pairs the device to their account

The device gets linked to the user's TaskMesh account through:

- browser pairing (preferred)
- or pairing code fallback

After pairing:

- TaskMesh knows which device belongs to which user
- the device can receive scoped execution requests
- the web app can show status, health, and trust controls

### 4. User connects Anthropic

The user pastes their Anthropic API key into the Integrations screen.

TaskMesh then:

- validates the connection
- stores the key encrypted
- remembers the selected default model
- uses Anthropic as the primary v1 model provider

### 5. User chats in the TaskMesh web UI

The user does not talk directly to Anthropic and does not talk directly to the
connector.

Instead, the user talks to **TaskMesh**.

TaskMesh is the orchestrator.

### 6. TaskMesh decides what happens next

When the user sends a message, TaskMesh:

1. loads the account context
2. loads the selected provider/model
3. loads the selected device
4. loads the current permission profile
5. gives Anthropic the allowed tool definitions
6. receives either:
   - a normal text response
   - or a request to use a tool

### 7. If a local action is needed, TaskMesh mediates it

If Anthropic wants to do something local, it does **not** directly control the
user's computer.

Instead:

1. Anthropic asks TaskMesh to use a tool
2. TaskMesh checks permission rules
3. TaskMesh asks for approval if needed
4. TaskMesh sends the approved action to the connector
5. the connector performs the local action
6. the connector sends the result back to TaskMesh
7. TaskMesh sends the result back into the model loop
8. TaskMesh streams the final response to the user

This is why TaskMesh is the mediator.

## Mental model

TaskMesh is like the **safe operating layer** between AI and the user's world.

- Anthropic provides intelligence
- the connector provides local execution
- the web app provides the UX and control surface
- TaskMesh ties them together and enforces trust

## Architecture diagram

```mermaid
flowchart TD
    U[User] --> WEB[TaskMesh Web App]
    WEB --> AUTH[Account + Auth Layer]
    WEB --> UI[Chat / Devices / Integrations / Permissions / Activity]

    UI --> ORCH[TaskMesh Orchestration Layer]
    AUTH --> ORCH

    ORCH --> DB[(Neon Postgres)]
    ORCH --> MODEL[Anthropic API]
    ORCH --> POLICY[Permissions + Approval Rules]
    ORCH --> GATEWAY[Device / Connector Gateway]

    GATEWAY --> CONNECTOR[TaskMesh Local Connector]
    CONNECTOR --> FILES[Local Files]
    CONNECTOR --> SHELL[Local Shell]
    CONNECTOR --> APPS[Future Local Apps / Tools]

    MODEL --> ORCH
    DB --> ORCH
    POLICY --> ORCH
    CONNECTOR --> GATEWAY
    GATEWAY --> ORCH
    ORCH --> UI
    UI --> U
```

## Request lifecycle diagram

```mermaid
sequenceDiagram
    participant User
    participant Web as TaskMesh Web App
    participant Core as TaskMesh Core
    participant Anthropic as Anthropic
    participant Connector as Local Connector
    participant Tools as Local Tools

    User->>Web: Sends message
    Web->>Core: Create run
    Core->>Anthropic: Send prompt + context + allowed tools

    alt Model replies with text only
        Anthropic-->>Core: Text response
        Core-->>Web: Stream answer
        Web-->>User: Show reply
    else Model requests a tool
        Anthropic-->>Core: Tool call request
        Core->>Core: Check permissions / approvals
        Core->>Connector: Send approved task
        Connector->>Tools: Execute local action
        Tools-->>Connector: Return output
        Connector-->>Core: Return result
        Core->>Anthropic: Inject tool result
        Anthropic-->>Core: Final answer
        Core-->>Web: Stream final answer
        Web-->>User: Show reply + activity
    end
```

## The product in one sentence

TaskMesh is a **web-first AI control platform** that lets a user connect their
AI provider, connect their computer, and safely let the model interact with
approved local tools through a clean, trusted interface.

## V1 truth

For v1, the clearest real version of this is:

- user signs in to TaskMesh
- user installs connector on computer
- user pairs device
- user connects Anthropic
- user chats in TaskMesh
- TaskMesh mediates AI + device + permissions

That is the real core product.

