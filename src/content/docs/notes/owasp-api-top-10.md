---
title: "OWASP API Security Top 10 (2023): API2 to API10"
description: "Study notes on the 2023 list in one page. API1, Broken Object Level Authorization, is not written up yet."
kind: note
tags: [api-security, owasp-api, notes]
order: 20
status: published
source: repo
---

Study notes on the 2023 edition, one section per category. API1 (Broken Object Level Authorization) is not written up yet. The last section covers three topics that are not on the 2023 list.

## API2:2023 Broken Authentication

Broken authentication covers any weakness in how an API verifies who is calling it, whether the caller is a person, a device, or another system. Verification normally uses a username and password, a token, multi-factor authentication, or a combination. The weaknesses appear when the provider does not implement strong authentication or implements it incorrectly.

### Why it is common

The authentication mechanism is exposed to everyone, so it is an easy target, and exploitation tools are generally available. Engineers often misjudge where the authentication boundary is, and the implementation is more complex than it looks. If it fails, an attacker can take over accounts, read personal data, and perform sensitive actions as the user, and the system usually cannot tell the difference.

Authentication is often one of the first lines of defense for an API, so a weakness here can turn straight into a data breach.

### Weak password policy

The policy does not force strong passwords or protect account management:

* Allows simple passwords.
* Allows brute force attempts against accounts.
* Lets users change a password or an account email without confirming the current password.
* Discloses a token or password in the URL.
* Allows many authentication attempts in one GraphQL request.
* Has no authentication on sensitive requests.

### Credential stuffing

Large numbers of username and password pairs, usually collected from earlier data breaches, are tried against the API. It works when the API allows unlimited attempts.

### Predictable tokens

Tokens produced by a weak generation process can be guessed, deduced, or calculated. Incremental or guessable token IDs are the typical case.

### Misconfigured JSON Web Tokens

JWTs let developers pick the signing algorithm, the key, and the payload contents, which leaves a lot of room for misconfiguration:

* The API accepts unsigned JWTs.
* The API does not check expiration.
* Sensitive information sits in the encoded payload.
* The JWT is signed with a weak key.

### Where the weaknesses come from

REST APIs are designed to be stateless, so the provider does not remember the consumer between requests. To make that work, APIs usually hand out a token at registration and expect it on later requests. That means the registration process, the token handling, and the token generator can each have their own weaknesses. If token generation does not use enough randomness (entropy), an attacker may be able to forge a token or hijack someone else's.

Password reset and multi-factor features have the same problem. Suppose a reset needs an email address and a six-digit code. If the API allows unlimited requests, guessing the code takes at most one million tries. A four-digit code takes at most ten thousand.

### Mitigation

* Know every flow that can authenticate to the API (mobile, web, deep links with one-click login) and ask engineers which ones were missed.
* Use standards for authentication, token generation, and password storage. OAuth is not authentication by itself, and neither are API keys.
* Treat password recovery endpoints like login endpoints for brute force, rate limiting, and lockout.
* Require re-authentication for sensitive operations such as changing the account email or 2FA phone number.
* Use multi-factor authentication where possible.
* Apply anti-brute-force controls that are stricter than normal rate limiting, plus account lockout or CAPTCHA and weak-password checks.
* Use API keys to authenticate API clients only, not users.

### References

* [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
* [Key Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Key_Management_Cheat_Sheet.html)
* [Credential Stuffing](https://owasp.org/www-community/attacks/Credential_stuffing)
* [CWE-204: Observable Response Discrepancy](https://cwe.mitre.org/data/definitions/204.html)
* [CWE-307: Improper Restriction of Excessive Authentication Attempts](https://cwe.mitre.org/data/definitions/307.html)
* [CWE-798: Use of Hard-coded Credentials](https://cwe.mitre.org/data/definitions/798.html)
* [Web Security Academy: Authentication](https://portswigger.net/web-security/authentication)
* [Web Security Academy: JWT Attacks](https://portswigger.net/web-security/jwt)

## API3:2023 Broken Object Property Level Authorization

Broken Object Property Level Authorization (BOPLA) combines two items from the 2019 list: excessive data exposure and mass assignment. OWASP merged them because both come from the same root cause, missing authorization checks at the level of an object's properties.

An endpoint is vulnerable if it:

* Exposes properties of an object that the user should not be able to read (previously "Excessive Data Exposure").
* Lets a user change, add, or delete the value of a sensitive property they should not be able to touch (previously "Mass Assignment").

### Excessive data exposure

The API responds with more than the request needs. It often happens when the provider expects the consumer to filter the results, so it sends the entire object. Asking for a name and getting back a date of birth, email, phone number, and details about other people is the same problem.

If a consumer requests their own account and the response also includes other users' accounts, the API is exposing excessive data.

This bypasses every control that protects the data, because the API simply hands it over. To detect it, test the endpoints and read what comes back. Fuzzing can help find hidden properties, and side-effect analysis may be needed when a property is not returned in the response.

### Mass assignment

The consumer sends more parameters than the application intended, and the application binds them to internal variables or objects. The consumer may then edit object properties or escalate privileges.

An account update function, for example, should only change a username, password, and address. If the consumer can also send the privilege level or an account balance and the application accepts it without checking against an allowlist, those values can be changed.

Take an account creation request with two parameters:

```json
{
  "User": "hapi_hacker",
  "Password": "GreatPassword123"
}
```

If the API documentation mentions an extra property, `isAdmin`, used to create administrator accounts, an attacker can add it:

```json
{
  "User": "hapi_hacker",
  "Password": "GreatPassword123",
  "isAdmin": true
}
```

If the API does not filter the input, the backend adds `"isAdmin": true` to the user object and the new user is effectively an administrator.

To test for mass assignment, find sensitive parameters in the documentation, add them to a request, and check in later requests whether the object changed.

### Mitigation

* When exposing an object, confirm the user should have access to every property you return.
* Avoid generic serializers like `to_json()` and `to_string()`. Pick the specific properties to return.
* Avoid functions that automatically bind client input to internal variables, objects, or properties.
* Allow changes only to the properties the client is meant to update.
* Validate responses against a schema as an extra layer, and enforce the data each method may return.
* Keep returned data structures to the minimum the endpoint needs.

### References

* [API3:2019 Excessive Data Exposure](https://github.com/OWASP/API-Security/blob/master/editions/2019/en/0xa3-excessive-data-exposure.md)
* [API6:2019 Mass Assignment](https://github.com/OWASP/API-Security/blob/master/editions/2019/en/0xa6-mass-assignment.md)
* [Mass Assignment Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html)
* [CWE-213: Exposure of Sensitive Information Due to Incompatible Policies](https://cwe.mitre.org/data/definitions/213.html)
* [CWE-915: Improperly Controlled Modification of Dynamically-Determined Object Attributes](https://cwe.mitre.org/data/definitions/915.html)

## API4:2023 Unrestricted Resource Consumption

The provider has no safeguards against excessive use of the API. That opens the door to denial of service (DoS) and to unnecessary cost. This category is the updated version of API4:2019 Lack of Resources & Rate Limiting.

### Why it matters

Every API request has a technical and a financial cost. Without limits there is a higher risk of DoS and DDoS, higher bills, and worse service for other users. Rate limiting also matters for monetization, since many providers sell higher request quotas to paying customers. Where infrastructure scales automatically with traffic, unlimited requests turn directly into a larger and easily preventable bill.

Exploitation needs only simple requests, which can be sent concurrently from one machine or from cloud resources. To find the problem, craft requests with parameters that control how many resources come back, then analyze response status, time, and length. The same applies to batched operations. An attacker cannot see the cost, but can infer it from the provider's pricing model.

### What can be missing

An API is vulnerable if at least one of these limits is missing or set badly (too low or too high):

* Execution timeouts
* Maximum allocable memory
* Maximum number of file descriptors
* Maximum number of processes
* Maximum upload file size
* Number of operations in a single client request (for example GraphQL batching)
* Number of records per page in a single response
* Spending limits with third-party service providers

### Mitigation

* Limit memory, CPU, restarts, file descriptors, and processes at the container level.
* Limit how often a client can call the API in a defined time frame.
* Tell the client when the limit is exceeded, with the limit and when it resets.
* Validate query string and body parameters on the server, especially the one that controls how many records are returned.
* Enforce maximum sizes on all incoming parameters and payloads, such as string length and array element count.

### References

* ["Availability", Web Service Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Web_Service_Security_Cheat_Sheet.html#availability)
* ["DoS Prevention", GraphQL Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/GraphQL_Cheat_Sheet.html#dos-prevention)
* ["Mitigating Batching Attacks", GraphQL Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/GraphQL_Cheat_Sheet.html#mitigating-batching-attacks)
* [CWE-770: Allocation of Resources Without Limits or Throttling](https://cwe.mitre.org/data/definitions/770.html)
* [CWE-400: Uncontrolled Resource Consumption](https://cwe.mitre.org/data/definitions/400.html)
* [CWE-799: Improper Control of Interaction Frequency](https://cwe.mitre.org/data/definitions/799.html)
* "Rate Limiting (Throttling)" in [Security Strategies for Microservices-based Application Systems](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-204.pdf), NIST

## API5:2023 Broken Function Level Authorization

Broken Function Level Authorization (BFLA) means API functions have insufficient access controls. Broken Object Level Authorization (BOLA) is about which data you can reach. BFLA is about which actions you can perform, such as altering or deleting data or using another role's functions, including administrative ones.

A fintech API with a BOLA flaw would let an attacker see another user's account balance. The same API with a BFLA flaw would let them transfer funds out of that account.

Exploitation means sending legitimate API calls to an endpoint that an anonymous or regular user should not reach. These flaws are easier to find in APIs than in web pages because APIs are structured and their functions are predictable. Authorization checks are hard to get right because modern applications have many roles, groups, and hierarchies (sub-users, users with more than one role).

### How it works

A user of one privilege level can use the API functions of another user, group, or level. Providers often have several levels, such as public users, merchants, partners, vendors, and administrators. BFLA can be used for lateral access to a similar group's functions, or for privilege escalation into a more privileged group. The most interesting functions handle sensitive information, resources that belong to another group, and administration such as user account management.

Privileged actions often live on different endpoints. A bank might use `/{userid}/account/balance` for customers and `/admin/account/{userid}` for administrators. If access control is missing on the admin path, an attacker can perform administrative actions and take over accounts.

Administrative functionality does not always sit on an admin path. It can depend on the HTTP method (GET, POST, PUT, DELETE). If the provider does not restrict methods, making a request with a different method may show a BFLA flaw.

When testing, look for anything an attacker could use: altering user accounts, deleting user resources, and reaching restricted endpoints. If an API lets partners add users to the partner group but does not restrict who can call that function, any user could add themselves to any group, and would likely reach that group's resources.

### Example

Take a deliberately vulnerable training API where a request to update a video is sent with DELETE in place of PUT. The response says "This is an admin function. Try to access the admin API". That points to an admin path for the same DELETE request (`/identity/api/v2/admin/videos/758`).

The admin path and method had no authorization controls, so the request succeeded.

### Mitigation

* Use one consistent authorization module that every business function calls, often provided by a component outside the application code.
* Deny all access by default and require explicit grants to specific roles for each function.
* Review endpoints for function level flaws with the business logic and the group hierarchy in mind.
* Make administrative controllers inherit from an abstract administrative controller that checks the user's group or role.
* Check group and role inside any administrative function that lives in a regular controller.

### References

* [CWE-285: Improper Authorization](https://cwe.mitre.org/data/definitions/285.html)
* [Forced Browsing](https://owasp.org/www-community/attacks/Forced_browsing)
* "A7: Missing Function Level Access Control", [OWASP Top 10 2013](https://github.com/OWASP/Top10/raw/master/2013/OWASP%20Top%2010%20-%202013.pdf)
* [OWASP Community Guide for Access Control](https://owasp.org/www-community/Access_Control)

## API6:2023 Unrestricted Access to Sensitive Business Flows

This category is about an attacker identifying and abusing an API-driven workflow. The abuse can mean spamming other users, buying up all the stock of a sought-after item, or stopping other people from using a feature. It is new in the 2023 list.

Exploitation usually starts with understanding the business model behind the API, finding the sensitive flows, and automating access to them. Little technical impact is expected. The harm lands on the business, for example by blocking legitimate customers from buying a product, or inflating the internal economy of a game. The issue is common because teams rarely look at the whole API against business requirements. Attackers work out which endpoints make up a workflow and how they fit together, and if protections exist, they look for ways around them.

### Flows

A flow is a series of requests and responses that lead to an operation. If a purchase flow does not restrict access, a scalper can automate requests to drain the stock of an item. A CAPTCHA that needs human interaction interrupts that automation and slows it down.

### Mitigation

Plan the mitigation in two layers. On the business side, identify the flows that could hurt the business if used excessively. On the engineering side, pick protections that fit that risk:

* Device fingerprinting: deny service to unexpected clients such as headless browsers, which pushes attackers toward costlier solutions.
* Human detection: CAPTCHA or more advanced methods such as typing patterns.
* Non-human pattern detection: for example, reaching "add to cart" and "complete purchase" in under a second.
* Consider blocking Tor exit nodes and well-known proxies.
* Secure and limit APIs consumed directly by machines (developer and B2B APIs). They often lack the protections other APIs have.

### References

* [OWASP Automated Threats to Web Applications](https://owasp.org/www-project-automated-threats-to-web-applications/)
* [API10:2019 Insufficient Logging & Monitoring](https://github.com/OWASP/API-Security/blob/master/editions/2019/en/0xaa-insufficient-logging-monitoring.md)

## API7:2023 Server Side Request Forgery

Server Side Request Forgery (SSRF) happens when a user can control the remote resources an application retrieves. The attacker supplies a URL through the API and the server fetches it. That can expose private data, scan the internal network, or lead to remote code execution. SSRF was also number 10 in the 2021 OWASP Top 10.

Exploitation needs an endpoint that accesses a client-supplied URI. Basic SSRF, where the response comes back to the attacker, is easier than blind SSRF, where there is no feedback. Modern development habits encourage fetching client-provided URIs, and missing or weak validation of them is common. Impact includes enumerating internal services (port scanning), information disclosure, bypassing firewalls and other controls, DoS, or using the server as a proxy to hide other activity.

### In-band SSRF

The server returns the content of the resource the user pointed it at. If the attacker supplies `http://example.com` to a vulnerable server, the server fetches it and sends the content back.

Intercepted request:

```
POST api/v1/store/products
headers...

{
  "inventory": "http://store.com/api/v3/inventory/item/12345"
}
```

Attack, with the URL replaced:

```
POST api/v1/store/products
headers...

{
  "inventory": "http://localhost/secrets"
}
```

Response:

```
HTTP/1.1 200 OK
headers...

{
  "secret_token": "<redacted>"
}
```

### Out-of-band (blind) SSRF

The server makes the request but does not send the fetched content back, so the attacker gets no direct sign that it worked. To know whether the request happened, the attacker needs to control the destination server.

The same attack against a blind-SSRF target returns an empty body:

```
HTTP/1.1 200 OK
headers...

{}
```

An empty response does not show whether the server is vulnerable. Instead of `http://localhost/secrets`, the attacker points the URL at a server they can watch. Burp Suite Collaborator (in Burp Suite Pro) provides one, and webhook.site is a free alternative that generates a random URL and logs any request made to it.

An out-of-band attack then looks like this:

```
POST api/v1/store/products
headers...

{
  "inventory": "https://webhook.site/<your-random-id>"
}
```

After sending the request, check the third-party site for new requests. If one arrived from the API's server, the API is vulnerable to out-of-band SSRF.

### Mitigation

* Isolate the resource-fetching mechanism in your network, since these features are meant to retrieve remote resources, not internal ones.
* Use allow lists where possible: remote origins users may fetch from, URL schemes and ports, and accepted media types.
* Disable HTTP redirections.
* Use a well-tested URL parser to avoid parsing inconsistencies.
* Validate and sanitize all client-supplied input.
* Do not send raw responses back to clients.

### References

* [Server Side Request Forgery](https://owasp.org/www-community/attacks/Server_Side_Request_Forgery)
* [Server-Side Request Forgery Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)
* [CWE-918: Server-Side Request Forgery (SSRF)](https://cwe.mitre.org/data/definitions/918.html)
* [Web Security Academy: SSRF](https://portswigger.net/web-security/ssrf)

## API8:2023 Security Misconfiguration

Security misconfiguration is a catch-all for weaknesses in the systems that host an API. It can happen at any level of the stack, from the network to the application, and the impact ranges from information disclosure to a full server compromise. Attackers look for unpatched flaws, common endpoints, and unprotected files and directories, and automated tools exist to find unnecessary services and legacy options.

### What it includes

* Misconfigured headers
* Misconfigured transit encryption
* Default accounts
* Unnecessary HTTP methods
* Missing input sanitization
* Verbose error messages

If the configuration reveals an unpatched vulnerability, a published exploit may be enough to compromise the API and its host.

#### Input handling

Missing input sanitization can let attackers upload malicious payloads. If an upload endpoint stores files in a web directory, an uploaded script can be run by browsing to its URL, which gives shell access to the web server. It can also cause unexpected application behavior.

#### Headers

Providers use headers to tell the consumer how to handle a response and what the security requirements are. Misconfigured headers can lead to information disclosure, downgrade attacks, and cross-site scripting. Extra services running alongside the API often add headers for metrics or as a sign of assurance.

* `X-Powered-By` reveals the backend technology, often with the exact service and version. That is enough to search for published exploits for it.
* `X-XSS-Protection` is meant to control the browser's XSS filter. A value of `0` means it is off and `1` means it is on. Current browsers have dropped that filter, so a Content Security Policy is the control to look for now.
* `X-Response-Time` comes from middleware that reports usage metrics. If the API is configured poorly, it becomes a side channel. Suppose a made-up account like `/user/account/thisdefinitelydoesnotexist` always returns about 25.5 ms, while a real account like `/user/account/1021` returns about 510 ms. An attacker can brute force account numbers and watch for the slower responses to learn which ones exist.

#### Transport encryption

Any API that returns sensitive information should use TLS, even if it is only internal, private, or for partners. Missing or misconfigured encryption sends data in cleartext, and an attacker who intercepts traffic with a tool like Wireshark in a man-in-the-middle position can read it.

#### Default accounts and methods

If a service keeps default credentials and they are known, an attacker can use them to take on that account's role, reach sensitive data or admin functions, and compromise the supporting systems. Unnecessary HTTP methods raise the risk that the application handles them badly or discloses information.

### Detection

Security misconfiguration is one of the few categories that web application scanners can detect. Scanners such as Burp Suite, Nessus, Qualys, OWASP ZAP, and Nikto check responses for version information, headers, cookies, transit encryption configuration, and parameters, and flag missing security measures. The same checks can be done by hand by inspecting headers, the TLS certificate, cookies, and parameters.

### Mitigation

* Build a repeatable hardening process that produces a locked-down environment quickly.
* Review and update configuration across the whole stack, including orchestration files, API components, and cloud services (for example S3 bucket permissions), and automate continuous checks in every environment.
* Use TLS for all communication between client, API, and any upstream or downstream components, internal or public.
* Allow only the HTTP verbs each API needs, and disable the rest.
* For browser-facing APIs, set a proper CORS policy and the applicable security headers.
* Restrict incoming content types to what the functionality requires.
* Make every server in the HTTP chain (load balancers, proxies, back ends) process requests the same way, to avoid desync issues.
* Define and enforce schemas for response payloads, including error responses, so exception traces do not leak.

### References

* [OWASP Secure Headers Project](https://owasp.org/www-project-secure-headers/)
* [Configuration and Deployment Management Testing, Web Security Testing Guide](https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/02-Configuration_and_Deployment_Management_Testing/README)
* [Testing for Error Handling, Web Security Testing Guide](https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/08-Testing_for_Error_Handling/README)
* [CWE-16: Configuration](https://cwe.mitre.org/data/definitions/16.html)
* [CWE-209: Generation of Error Message Containing Sensitive Information](https://cwe.mitre.org/data/definitions/209.html)
* [CWE-319: Cleartext Transmission of Sensitive Information](https://cwe.mitre.org/data/definitions/319.html)
* [CWE-444: Inconsistent Interpretation of HTTP Requests](https://cwe.mitre.org/data/definitions/444.html)
* [CWE-942: Permissive Cross-domain Policy with Untrusted Domains](https://cwe.mitre.org/data/definitions/942.html)
* [Guide to General Server Security, NIST SP 800-123](https://csrc.nist.gov/publications/detail/sp/800-123/final)

## API9:2023 Improper Inventory Management

This category covers exposing non-production and unsupported API versions. Those versions rarely get the same security attention as production, which makes them a way into other vulnerabilities.

Attackers typically get in through old API versions or endpoints that were left running unpatched with weaker requirements, or through a third party that has no reason to hold the data. Outdated documentation makes problems harder to find and fix, and a missing asset inventory and retirement plan leaves unpatched systems running. Microservices and cloud deployment make it easy to expose API hosts by accident. Google dorking, DNS enumeration, and internet-wide search engines are often enough to find targets.

Different versions or deployments are sometimes connected to the same database with real data, so an old version can give access to administrative functions or known vulnerabilities, and from there to sensitive data or the server.

### How it shows up

Old versions are more likely to hold vulnerabilities because nobody patches them. APIs still in development are usually less secure than production. Finding such an API is only the first step, and it can lead to excessive data exposure, information disclosure, mass assignment, missing rate limits, and injection.

Testing can start from outdated documentation, changelogs, and version history in repositories. If the docs mention `apiv1.org/admin` while the API now uses `apiv3.org/admin`, it is worth checking whether v1 and v2 still respond. A changelog may even say why v1 was retired, which points at weaknesses to test for. Versions often appear in paths (`/v1/`, `/v2/`, `/v3/`), and APIs still in development often use `/alpha/`, `/beta/`, `/test/`, `/uat/`, and `/demo/`.

Without documentation, guessing, fuzzing, and brute force can also reveal older and non-production versions. Newer versions usually appear on a new path:

* `api.target.com/v3`
* `/api/v2/accounts`
* `/api/v3/accounts`
* `/v2/accounts`

Versions can also be set in a header:

* `Accept: version=2.0`
* `Accept: api-version=3`

Or in a query parameter or the request body:

* `/api/accounts?ver=2`

```
POST /api/accounts

{
  "ver": 1.0,
  "user": "hapihacker"
}
```

Non-production versions are anything not meant for end users, for example:

* `api.test.target.com`
* `api.uat.target.com`
* `beta.api.com`
* `/api/private`
* `/api/partner`
* `/api/test`

### Mitigation

* Inventory all API hosts, with environment (production, staging, test, development), who should have network access (public, internal, partners), and API version.
* Inventory integrated services, including their role, the data exchanged, and its sensitivity.
* Document authentication, errors, redirects, rate limiting, CORS policy, and every endpoint with its parameters, requests, and responses.
* Generate documentation automatically from open standards and build it in the CI/CD pipeline. Make it available only to those authorized to use the API.
* Protect every exposed version with external controls such as an API security firewall, not only the current production one.
* Keep production data out of non-production deployments. If that is unavoidable, give those endpoints the same protection as production.
* When a newer version fixes security problems, do a risk analysis for the old one: backport the fixes if compatibility allows, or retire it quickly and move all clients over.

### References

* [CWE-1059: Incomplete Documentation](https://cwe.mitre.org/data/definitions/1059.html)
* [OpenAPI Initiative](https://www.openapis.org/)

## API10:2023 Unsafe Consumption of APIs

This is the one item on the list that is about the API consumer rather than the provider. It is a trust problem. Data from a third-party API should be treated with the same suspicion as end-user input, meaning little to no trust. If the third party is compromised, the connection back to the consumer becomes a new path for the attacker, and an organization that consumes that data insecurely can be compromised through it.

### Why it happens

Exploiting it means identifying the services the target API integrates with and possibly compromising them. That information is often not public, and the integrated service is often not easy to exploit. Developers tend to trust and not verify the endpoints that talk to external APIs, with weaker requirements for transport security, authentication and authorization, and input validation. The impact depends on what the API does with the pulled data: sensitive information exposure, many kinds of injection, or denial of service.

Most of the 2023 list is about the provider side. An API is often the path of least resistance, so a compromised third-party provider can become another attack vector into every business connected to it. If the connection is unencrypted, the data can be captured in clear text. If the third party is not held to the same standards as an Internet-facing API, it can also be vulnerable to injection, authorization flaws, and other attacks.

### Mitigation

* Assess the API security posture of service providers before integrating.
* Make sure all interactions with integrated APIs use TLS.
* Validate and sanitize data received from integrated APIs before using it.
* Keep an allowlist of the locations an integrated API may redirect yours to, and do not follow redirects blindly.

### References

* [Web Service Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Web_Service_Security_Cheat_Sheet.html)
* [Input Validation Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)
* [Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Injection_Prevention_Cheat_Sheet.html)
* [Transport Layer Protection Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Protection_Cheat_Sheet.html)
* [Unvalidated Redirects and Forwards Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html)
* [CWE-20: Improper Input Validation](https://cwe.mitre.org/data/definitions/20.html)
* [CWE-200: Exposure of Sensitive Information to an Unauthorized Actor](https://cwe.mitre.org/data/definitions/200.html)
* [CWE-319: Cleartext Transmission of Sensitive Information](https://cwe.mitre.org/data/definitions/319.html)

## Not on the 2023 list

### Injection

Injection was API8:2019. It happens when the API passes client input to a backend interpreter without separating data from commands. The usual forms are SQL injection, NoSQL injection, and operating system command injection.

The API does not filter the input, so the supporting infrastructure treats data from the request as code and runs it. If an attacker sends SQL in a field and the API hands it to a SQL database, the database executes it.

Clues that injection is possible are verbose error messages, odd HTTP status codes, and unexpected behavior. For example, sending `' OR 1=0--` as an address during registration may produce a database error:

```
POST /api/v1/register HTTP/1.1
Host: example.com

{
  "Fname": "hAPI",
  "Lname": "Hacker",
  "Address": "' OR 1=0--"
}
```

A response such as "Error: You have an error in your SQL syntax" means the input reached the database. Any response that comes straight from a database or supporting system points the same way.

Finding injection means testing endpoints, watching how the API responds, and crafting requests that try to manipulate the backend.

#### Mitigation

* Keep data separate from commands and queries.
* Prefer a safe API with a parameterized interface.
* Validate, filter, and sanitize all client-provided data and all data from integrated systems, using one well-maintained library.
* Define data types and strict patterns for every string parameter.
* Limit the number of records returned, so an injection cannot dump everything.

### Insufficient logging and monitoring

This was API10:2019. Without logging and monitoring, attacks on an API go unnoticed until it is far too late, and there is no evidence to work from afterwards.

Logs show patterns in API usage and how an API is abused. They give an audit trail that compliance often requires, and the logs need integrity so an attacker cannot alter them. Monitoring helps spot suspicious activity and anomalous user behavior.

#### Mitigation

* Log failed authentication attempts, denied access, and input validation errors.
* Use a log format that a log management system can consume, with enough detail to identify the actor.
* Treat logs as sensitive data and protect their integrity at rest and in transit.
* Aggregate logs from the whole stack in a SIEM, and monitor the infrastructure, network, and API.
* Build dashboards and alerts for suspicious activity.

### Business logic flaws

Business logic flaws (BLF) are intended features of an application that an attacker can use maliciously. They are specific to each API provider's policies and features, so there is no one-size-fits-all test, and automated scanners struggle to find them because the flaw is part of normal use.

Two common causes are misplaced trust and the assumption that clients only use the browser UI. For example, if an API has an upload feature that tells users to upload only certain encoded payloads but does not validate them, a user can upload any file as long as it is encoded.

Credentials such as API keys, tokens, and passwords also get stolen and leaked. A trusted consumer whose credentials are stolen becomes a way in.

Signs of a possible flaw in the API documentation are statements like:

* "Only use feature X to perform function Y."
* "Do not do X with endpoint Y."
* "Only admins should perform request X."

Those statements suggest the provider is trusting you to behave. An attacker can simply ignore them and see whether a technical control exists.

If a login request carries a flag such as `MFA=true`, changing it to `false` is worth trying:

```
POST /api/v1/login HTTP/1.1
Host: example.com

UserId=hapihacker&password=arealpassword!&MFA=true
```

To test for these flaws, study how the business and the API work, then try to break the assumptions the design makes.

#### Mitigation

* Threat model the business processes and workflows the API supports during design.
* Reduce or remove trust relationships between users, systems, and components.
* Train developers on secure coding and on spotting logic flaws while designing and coding.
* Offer a bug bounty program, third-party penetration testing, or a disclosure policy, so people outside the project can report flaws.
