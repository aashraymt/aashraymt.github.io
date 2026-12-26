---
title: "API authentication"
description: "How APIs identify callers, how OAuth and tokens work, and where the code around them leaks: errors, headers, cookies, paths, and missing rate limits."
kind: note
tags: [api-security, oauth, notes]
order: 10
status: published
source: repo
---

The first half covers methods, OAuth 2.0, and tokens. The second half covers the places where authentication code gives things away. The vulnerability categories are in the [OWASP API Security Top 10 notes](/notes/owasp-api-top-10/).

## Authentication vs authorization

| Concept | Meaning |
| --- | --- |
| Authentication | Identifies who is making the request (user or machine) |
| Authorization | Determines what that entity is allowed to do |

Per-user authorization depends on authenticating the entity first.

## API authentication methods

### 1. Basic authentication

* Uses the `Authorization` HTTP header with the `Basic` scheme.
* Sends `username:password` as Base64, which is an encoding, not encryption.
* Often used for quick machine or user identity checks.
* Risk: the credentials go out with every request and are trivially decoded by anyone who sees them, so TLS is mandatory.

### 2. API keys

* A single static token that identifies the calling app.
* Used for rate limiting, throttling, monetization, and analytics.
* Simple to implement, but limited: it identifies the app, not the user.
* Keys often end up hardcoded in source or leaked through logs.

### 3. mTLS (mutual TLS)

* Both client and server present certificates.
* Strong, encrypted machine authentication.
* Certificate management is complex, and it is not suited to end-user authentication.

### 4. Token-based authentication

* Tokens are issued by an identity provider (IdP) and verified by the API.
* Supports expiration, refresh, audiences, scopes, and embedded claims such as roles.
* Makes stateless, scalable API authentication possible.

## OAuth 2.0 and OpenID Connect (OIDC)

### OAuth 2.0

* A delegation protocol for controlled access to APIs.
* Apps no longer have to handle user credentials: access without password sharing.
* OAuth 2.0 dates from 2012. OAuth 2.1 folds in the later security guidance: PKCE is required for the authorization code flow, and the implicit and password grants are gone.

### OpenID Connect

* An identity layer built on top of OAuth 2.0.
* Adds user identity information such as email and profile.
* Enables federated login (for example "Sign in with Google") and SSO. It is not typically used for machine-only APIs.

### OAuth architecture

| Actor | Description |
| --- | --- |
| Resource Owner (RO) | The user who owns the data |
| Client | The application requesting access |
| Authorization Server (AS) | Authenticates the user and issues tokens |
| Resource Server (RS) | The API hosting the protected resources |

Flow summary: the user authorizes, the client receives a token, and the client calls the API with that token.

### OAuth is delegation, not authorization

The user delegates limited access to an app. The actual authorization decisions still happen at the API (the resource server).

An analogy: your boss (resource owner) gives you (client) a signed note (token) to take to the bank (API). The bank may still refuse certain actions. Delegation does not mean full access.

### Common OAuth flows

| Flow | Use case | Involves user | Refresh token |
| --- | --- | --- | --- |
| Authorization Code (with PKCE) | Web and mobile apps | Yes | Yes |
| Refresh Token | Session renewal | Needs a valid refresh token | Yes |
| Client Credentials | Machine to machine | No | No |

#### Authorization Code flow (with PKCE)

Best for user-facing web and mobile apps.

1. The client redirects the user to `/authorize` with a `code_challenge`.
2. The user authenticates and the authorization server returns a one-time code.
3. The client sends a `/token` request with the `code_verifier`.
4. The server issues an access token and a refresh token.

PKCE stops a stolen authorization code from being redeemed by someone else.

#### Refresh Token flow

* Used to get new access tokens without a new login.
* Refresh tokens are long-lived (hours to months).
* Rotate refresh tokens where possible.

#### Client Credentials flow

* For backend jobs, cron tasks, and microservices.
* No user interaction.
* The client sends its own credentials to get an access token.
* Access tokens are short-lived and there is no refresh token.

## Tokens

### Token formats

| Type | Description | Pros | Cons |
| --- | --- | --- | --- |
| By reference (opaque) | Random string validated through introspection | Privacy | Needs an extra call |
| By value (JWT) | Self-contained and signed | Fast, no lookup | Sensitive data is exposed if it leaks |

### Token purposes

| Token | Used by | Purpose |
| --- | --- | --- |
| Access token | Client to API | Grants API access |
| Refresh token | Client to authorization server | Gets new access tokens |
| ID token | Client only | Provides identity (OIDC) |

### Token types

| Type | Analogy | Description |
| --- | --- | --- |
| Bearer | Cash | Whoever holds it can use it |
| Proof of Possession (PoP) | Credit card plus PIN | The holder must prove ownership of the token (DPoP or mTLS) |

## JSON Web Tokens (JWT)

Structure: `<Header>.<Payload>.<Signature>`

* Header: algorithm (`alg`) and key ID (`kid`).
* Payload: `sub`, `iss`, `aud`, `exp`, `iat`, `scope`, and custom claims.
* Signature: protects integrity.

A JWS is a signed JWT (the common case). A JWE is an encrypted JWT, used when the contents must be confidential.

Security tips:

* Reject `alg: none`.
* Validate the signature, `exp`, `aud`, and `iss`.
* Do not trust token contents without verifying the signature.
* Do not rely on a client decoding a JWT to make security decisions.

## Scopes and claims

| Concept | Description | Example |
| --- | --- | --- |
| Scope | What an app can do | `invoice_read` |
| Claim | Who the user is, or attributes of the user | `"email": "jacob@example.com"` |

* Scopes are coarse-grained, app-level permissions.
* Claims are fine-grained, user-level data.

```json
{
  "sub": "jacob123",
  "scope": "invoice_read",
  "department": "Finance"
}
```

Best practices:

* Keep scopes broad and few (`invoice_read`, not `invoice_read_1`).
* Use claims for fine-grained resource checks.
* Include only trusted attributes.
* Never put sensitive data in claims.
* Combine both for layered authorization.

## API gateway and token validation

| Component | Role |
| --- | --- |
| Gateway | Validates tokens and checks scopes |
| API | Evaluates claims for fine-grained access |

1. The gateway receives the token and validates it: the signature for a JWT, or the introspection endpoint for an opaque token.
2. The gateway passes a JWT downstream, exchanging the opaque token for one if needed.
3. The API verifies the claims and applies access rules.

Every layer validates identity and intent, which fits a Zero Trust design.

## API-to-API token strategies

| Method | Description | Use case |
| --- | --- | --- |
| Exchange | Request a new token with reduced scopes | Scoped delegation |
| Embed | Pass downstream tokens inside the main token | Controlled service chaining |
| Share | Reuse the token (same trust zone only) | Internal APIs |

## Checklist: tokens and flows

* Send credentials only over TLS, and prefer tokens over Basic authentication.
* Use Authorization Code with PKCE for user-facing apps and Client Credentials for machine-to-machine calls.
* Validate the signature, `exp`, `aud`, and `iss` on every JWT, and reject `alg: none`.
* Keep access tokens short-lived and rotate refresh tokens.
* Keep scopes coarse and enforce fine-grained authorization inside the API using claims.

## Error disclosure

Error disclosure means exposing too much information in error messages, especially through APIs. Even if an error never shows up in the UI, it is still returned in the response (in Postman, the console, or a script), and an attacker reads it there.

### Why it is dangerous

* Errors can expose internal details: frameworks (Spring means Java), database technologies, stack traces, and library versions that may have known CVEs.
* Attackers use that to learn the tech stack, find known vulnerabilities, and craft better attacks.

### Bad and good error handling

**Bad:** a detailed message such as `"SQL syntax error at line 4 in com.spring..."`. It tells the attacker the app uses the Spring Framework and probably Java, which is a starting point.

**Good:** a generic message such as `"An error occurred. Please try again."`. It does not confirm whether an email exists or whether an injection worked.

### Security-aware error handling

Do:

* Fail early, so malicious attempts stop quickly.
* Use generic error messages for users.
* Send detailed error information only to developers and support, for example through internal logs.
* Use error IDs to trace errors without revealing details to users.
* Use `try`/`catch` blocks to stop execution on unexpected errors and to control what gets logged and what gets returned.

Do not:

* Return raw stack traces or system errors to users.
* Let unhandled exceptions reach the frontend or the client.
* Leak details about the backend technology or logic.
* Return different error responses that allow user enumeration.

### Code patterns to watch

* `try`/`except` in Python or `try`/`catch` in Node.js: do not just `print(error)` or `return error`. Log the error securely on the backend instead.
* Some frameworks (Express and Django, for example) can return uncaught errors automatically.

### Think like an attacker

Ask how an error could help someone attack you. Attackers do not only use the UI, they hit the API directly, so protect the frontend and the backend the same way.

GitHub returns a 404 for a private page you are not authorized to see, even though the page exists. That prevents enumeration of private resources.

| Do | Do not |
| --- | --- |
| Fail early | Return detailed technical information |
| Use generic public errors | Let stack traces reach the client |
| Log details privately | Help attackers learn the system |
| Use error IDs to link logs | Show differences between existing and missing users or emails |
| Stop on unknown exceptions | Assume everyone uses the UI |

## Server information leaks

A server can reveal its type, version, and tech stack in HTTP response headers. Attackers use that to understand the stack, find CVEs, and exploit them. Even logged-in APIs can leak this, because attackers skip the UI and call the API directly.

### Where the leak happens

Response headers, visible in Chrome DevTools, Postman, Node.js scripts, and `curl -I`. Common examples:

* `Server: Uvicorn` or `Server: nginx`
* `X-Powered-By: Express`
* `Version: 1.2.3` or similar

Uvicorn tells an attacker the server is Python-based, and its source code and CVEs are public. nginx is very common and is also used as a cache or reverse proxy. The less common the server, the more it stands out.

### Attack process

1. Open Chrome DevTools, go to the Network tab, and look at the headers.
2. Find the server header (for example `Server: Uvicorn`).
3. Look the server up online to understand its ecosystem.
4. Search for known vulnerabilities (for example "Uvicorn CVEs").
5. Use that to craft attacks or find misconfigurations.

### Headers to look for

| Header | Why it is risky |
| --- | --- |
| `Server` | Reveals the server software (for example Apache) |
| `X-Powered-By` | Exposes the framework (for example Express) |
| `Version` | Gives the exact version |

### Removing server information

| Server | Method |
| --- | --- |
| Uvicorn | Start it with `--no-server-header` |
| nginx | `server_tokens off;` in `nginx.conf` hides the version (the name `nginx` stays) |
| Express/Node.js | Use the `helmet` package or `app.disable('x-powered-by')` |
| IIS | Remove the header through configuration settings |
| Others | Search for "[server] remove server header" |

Most modern servers have a built-in option to hide identifying headers.

## Cookies

Cookies store key-value data on the user's device. They can persist across sessions and are used for authentication, session tracking, and personalization. If they are not protected, the data in them can be stolen, modified, or abused.

### Common cookie risks

1. **Cookie forging:** a malicious user alters cookie data to impersonate someone or escalate privileges.
2. **Harvesting through JavaScript:** if cookies are readable by JavaScript and the site has a cross-site scripting (XSS) flaw, the cookies can be stolen.
3. **Harvesting in transit:** cookies sent over plain HTTP can be intercepted, for example in a man-in-the-middle attack.

### Cookie attributes

| Attribute | Purpose |
| --- | --- |
| `Secure` | Sends the cookie only over HTTPS |
| `HttpOnly` | Stops JavaScript from reading the cookie |
| `Path` | Restricts the cookie to specific URLs or subdirectories |
| `SameSite` | Limits cross-site sending, which helps against CSRF |
| `Expires` / `Max-Age` | Sets the lifespan of the cookie |

### How attackers look at cookies

* Inspect them in browser dev tools (Network tab, headers).
* Split the cookie string on its delimiters: `;` between pairs and `=` between key and value.
* Look for session IDs, user roles, booleans or numbers that are easy to guess or change, and Base64 or URL-encoded values.

Base64 data can be decoded, modified, re-encoded, and sent back.

Example workflow:

1. Extract the cookie.
2. Decode or inspect the data.
3. Modify values (a session ID or a role, for example).
4. Re-encode if needed (Base64, for example).
5. Send the cookie back in the request.
6. Watch whether access changes or behavior shifts.

### Best practices

Treat cookies as untrusted input: validate and sanitize them like any other user input. Set these flags:

| Flag | Why it matters |
| --- | --- |
| `HttpOnly` | Blocks access from JavaScript, which reduces the impact of XSS |
| `Secure` | Prevents theft over unsecured HTTP |
| `Expires` | Makes the cookie delete itself after a defined period |

Store only what is necessary in a cookie (a session ID, for example), never business logic, table names, roles, or sensitive IDs.

### Check your own cookies

Open your own site and inspect its cookies. Can you decode or understand anything easily? Is sensitive logic stored in plain or encoded form? Are the values guessable or modifiable?

| Do | Do not |
| --- | --- |
| Set `HttpOnly`, `Secure`, and `Expires` | Let JavaScript read cookies unless necessary |
| Treat cookies as untrusted input | Store sensitive data or business logic in them |
| Decode and test cookie values the way an attacker would | Assume cookies cannot be modified or stolen |
| Review all cookies through the response headers | Forget that cookies are visible and modifiable |

## Path traversal

A path traversal vulnerability lets an attacker reach files or directories outside the intended web root. It can come from:

* Dynamic file includes that use user input directly in file paths.
* Misconfigured servers.
* Loose API specs, such as parameters typed as plain strings with no constraints.

### Why it is dangerous

It can expose sensitive files such as `/etc/passwd` on Linux, environment configs, log files, and source code, and with them secrets, credentials, and internal logic.

### Common causes

| Category | Example |
| --- | --- |
| Insecure coding | Using user input directly in file paths |
| Loose input validation | Accepting raw strings with no constraints |
| Server misconfiguration | Directory listings enabled, includes outside the web root allowed |
| Poor API specs | Parameters defined too loosely (a string with no restrictions) |

### Exploitation

```
GET /view?file=../../../../etc/passwd
```

Techniques:

* `../` or `..\` to move up directories.
* Encoding tricks: URL encoding (`%2e%2e%2f`), Unicode and ASCII variants, and double encoding to bypass filters.

Attackers use fuzzing tools to generate thousands of these variations.

### Developer mistake example

```php
// Vulnerable code
include($_COOKIE['template']);
```

If the cookie holds `template=../../etc/passwd`, this can be exploited. The code treats the input as safe because it comes from a cookie, which is a mistake.

### Defense

1. **Sanitize input.** Define the exact values that are allowed (whitelist IDs, paths, formats) and avoid accepting raw file paths from users.
2. **Fix API specs.** Avoid `"type": "string"` for critical parameters. Add maximum lengths, patterns or enums, and strict schemas.
3. **Harden the server.** Disable directory listings, disallow includes above the web root, and move sensitive files outside the web root or onto separate drives.
4. **Improve file access logic.** Never use a file path straight from user input. Map the input to a validated ID and look the path up on the server.
5. **Fail safely.** If file access fails or the request looks suspicious, do not proceed. Log the error securely and stop.

### Testing

* Run automated path traversal fuzzing.
* Use static code analysis to find `file_get_contents()`, `include()`, `fs.readFile()`, and similar calls that take a variable.

| Do | Do not |
| --- | --- |
| Validate and sanitize all user input | Use raw strings for file paths |
| Harden server configs (disable listings, and so on) | Leave the web root unrestricted |
| Reference files by ID | Include user-controlled paths |
| Add strict API specs (for example `maxLength`) | Use loose `"string"` types everywhere |
| Log and stop on unexpected input | Proceed with unknown file access |
| Keep sensitive files off the web root | Assume cookies or headers are safe by default |

Path traversal is easy to introduce by accident and easy to exploit if nothing checks it. The fix is a combination of secure coding, strong input validation, tight specs, server-side controls, and safe failure, starting from the habit of treating every input as hostile, including paths, cookies, and headers.

## Rate limiting

Rate limiting controls how many requests a client can make to a server within a time frame. It helps against abuse, brute-force login attempts, resource exhaustion, and some denial of service. A large distributed attack needs more than this.

### Why it matters

* **Security:** prevents brute-force attacks on login endpoints, API keys, and tokens, and helps identify abusive clients.
* **Stability:** keeps usage fair across users and prevents downtime from overuse.
* **Cost control:** protects against usage spikes that drive up cloud and server costs.

### Common methods

| Method | Description |
| --- | --- |
| Fixed window | Limits requests per fixed time block (for example 100 per minute) |
| Sliding log | Records a timestamp for each request and counts recent ones |
| Token bucket | Tokens are added at a set rate and each request removes one |
| Leaky bucket | Requests are processed at a fixed rate and the queue overflows if there are too many |

Many APIs use token bucket or leaky bucket algorithms for flexibility and accuracy.

### When a limit is hit

The server returns HTTP 429 (`Too Many Requests`). The response may include a `Retry-After` header and rate limit headers such as `X-RateLimit-Limit` and `X-RateLimit-Remaining`.

### Where to apply limits

| Layer | Why |
| --- | --- |
| API gateway | One central point for limiting all requests |
| Endpoint | Tighter limits on sensitive endpoints |
| User or IP | Stops one user or IP from exhausting resources |
| Per token or API key | Limits by credential type or tier |

### Pitfalls

* Over-restricting hurts legitimate users.
* Ignoring distributed abuse (an attacker using many IPs).
* Not providing clear rate limit headers for developers.
* Not resetting limits consistently, especially with fixed windows.
* No fallback or error handling when limits are triggered.

### Best practices

| Practice | Benefit |
| --- | --- |
| Use `429 Too Many Requests` consistently | Standard HTTP response for rate limits |
| Provide a `Retry-After` header | Helps clients back off and retry properly |
| Different limits for different users | Premium and free, anonymous and authenticated |
| Monitor and log rate limit hits | Detects abuse and misconfiguration |
| Use gateway tools or middleware | Standardizes enforcement |

### Rate limits for security use cases

| Use case | What to limit |
| --- | --- |
| Login attempts | Per username and IP, to prevent brute force |
| Token generation | Prevents API key abuse and token spamming |
| Sensitive endpoints | Access to data or admin operations |
| Search endpoints | Scraping and enumeration |

## Checklist: leaks and limits

* Return generic errors to clients, log details privately, and tie them together with error IDs.
* Remove `Server`, `X-Powered-By`, and version headers.
* Set `HttpOnly`, `Secure`, `SameSite`, and an expiry on cookies, and treat cookie values as untrusted input.
* Map user input to validated IDs instead of building file paths from it, and keep sensitive files outside the web root.
* Rate limit login, token, and sensitive endpoints, and return 429 with `Retry-After`.
