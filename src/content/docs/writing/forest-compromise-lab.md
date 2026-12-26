---
title: "Forest compromise lab: external to Domain Admin"
description: "Web command injection on the perimeter, a Ligolo-ng pivot, and a Golden Ticket from the child domain to the forest root, with what a defender could see at each step."
kind: writeup
category: "Active Directory"
tags: [active-directory, red-team, detection, writeup]
date: 2025-12-01
limit: "The detections are my analysis of the chain. I have not built or tested them."
repo: https://github.com/aashraymt/Red-Teaming-Simulation
status: published
source: repo
---

<div class="callout info">

TL;DR: This is a red team lab I built and ran in an isolated environment between Sep and Dec 2025. It chains a public-facing web compromise into an internal pivot with Ligolo-ng, credential spraying and LSA secret extraction across the internal network, and a KRBTGT Golden Ticket to jump from a child domain controller to the parent and compromise the whole forest.

</div>

| | |
|---|---|
| Category | Active Directory, red team |
| Difficulty | Lab |
| Platform | Isolated lab I built |
| Date | Sep 2025 to Dec 2025 |
| Tools | Kali, Nmap, Burp Suite, Ligolo-ng, CrackMapExec, Impacket (secretsdump, ticketer, getST, psexec, lookupsid), SQLite3, Firefox artifact analysis |
| Mapping | Exploit Public-Facing Application (T1190), Command and Scripting Interpreter (T1059), Remote Services: SSH (T1021.004), Credentials from Web Browsers (T1555.003), Protocol Tunneling (T1572), Password Spraying (T1110.003), OS Credential Dumping: LSA Secrets (T1003.004), Steal or Forge Kerberos Tickets: Golden Ticket (T1558.001) |

## Scope and environment

Most of my practice before this was single machines. Real intrusions are chains: a web bug gets a foothold, the foothold gives credentials, the credentials open the internal network. I wanted to run a whole chain once, across a network boundary and a domain trust, so I understood how each step sets up the next one.

I built the lab myself. The attack path follows the external-to-forest chain taught in CyberWarFare Labs' Certified Red Team Analyst course. Everything ran in an isolated lab, and this page keeps to technique and reasoning. Hashes, tickets, and passwords are left out on purpose.

There are three zones: an external Linux web server, an internal network reachable only through that host, and an Active Directory forest with a child domain and a parent domain.

```text
  internet
     |
     v
  [ web server ]  --- command injection ---> read a sensitive file
     |  recovered credentials
     v
  [ Linux host ] --- SSH, then browser artifacts ---> more credentials
     |  Ligolo-ng tunnel
     v
  == internal network ==
     |
     v
  [ child domain controller ] --- credential spraying, LSA secrets
     |  KRBTGT hash -> forged ticket
     v
  [ parent domain controller ] ---> forest compromise
```

## Recon and approach

I started from the outside with service discovery against the external web server, then looked for an application-layer flaw I could drive into code execution. The high-level plan was the standard adversary life cycle: initial access on the perimeter, credential recovery, a pivot into the internal network, lateral movement and privilege escalation in AD, then abuse of a domain trust to reach the forest root.

## Exploitation

### Initial access and perimeter foothold

The external web application was vulnerable to command injection, which I used to read sensitive files on the host and recover credentials. Those credentials gave me SSH access to the perimeter Linux host, turning a web flaw into an interactive foothold.

On the host I enumerated local artifacts for more credentials. Browser artifacts (a Firefox profile) held additional stored credentials, which I recovered by parsing the profile's SQLite databases. This is a common and realistic source of reusable secrets on a workstation-style host.

### Pivot into the internal network

The internal network was not routable from outside, so I set up a tunnel with Ligolo-ng through the compromised perimeter host. That gave my tooling a route into the isolated segment, where I could enumerate Active Directory hosts and users.

### Lateral movement and privilege escalation

With internal reachability, I used CrackMapExec for credential spraying across the internal hosts to find where the recovered credentials were valid and where they granted elevated access. On a host where I gained sufficient privilege, I dumped LSA secrets to recover further credentials. This credential-harvesting loop (spray, land, dump, repeat) is what carried me toward the domain controllers.

### Crossing the domain boundary with a Golden Ticket

I reached the child domain controller and extracted the KRBTGT account hash for the child domain. The KRBTGT hash lets you forge Kerberos ticket-granting tickets (a Golden Ticket) for that domain, with arbitrary group membership and validity. It works across the trust because Windows does not filter SID history between domains in the same forest, so a ticket forged in the child can claim groups from the parent. Using Impacket, I forged a Golden Ticket and used it to move laterally to the parent domain controller, then dumped the parent domain Administrator credentials. That gave full control of both the child and parent domains, and with the forest root compromised, the whole forest.

The privilege path was command injection, recovered and sprayed credentials, LSA secrets, and the Golden Ticket forgery.

## Detection and mitigation

This is my after-the-fact defender's read of the same chain. I did not deploy or test these detections.

**Command injection on the web app (Exploit Public-Facing Application, T1190; Command and Scripting Interpreter, T1059).**
- Telemetry: web access and application logs, and host process-creation events showing the web service account spawning a shell.
- Detection would key on: the web server process launching `sh`/`bash` or reading sensitive files, and request parameters containing shell metacharacters.
- Fix: validate and parameterize input, never pass user input to a shell, run the web service as a low-privilege account, and keep secrets off the web host.

**Credentials from files and browser artifacts (Credentials In Files, T1552.001; Credentials from Web Browsers, T1555.003).**
- Telemetry: file access to browser profile databases and to credential-bearing config files by unexpected processes.
- Detection would key on: a non-browser process reading files in a Firefox profile (`logins.json`, `key4.db`, `places.sqlite`), and reads of sensitive config by the web service account.
- Fix: do not store reusable secrets on perimeter hosts, use a password manager that does not expose plaintext at rest, and segment credentials by tier.

**Ligolo-ng pivot (Protocol Tunneling, T1572).**
- Telemetry: NetFlow and host network telemetry showing a long-lived tunnel and traffic from the perimeter host into the internal segment on unusual ports.
- Detection would key on: a perimeter host originating connections to internal hosts it has no business reaching, and tunneling patterns (persistent, multiplexed connections).
- Fix: strict egress and east-west segmentation, so a DMZ host cannot route into internal subnets; monitor for new internal reachability from perimeter systems.

**Credential spraying and LSA secrets (Password Spraying, T1110.003; LSA Secrets, T1003.004).**
- Telemetry: authentication logs (4625/4624) showing one credential across many hosts, and access to the `SECURITY` registry hive (event 4663 with auditing on, or a remote registry session) for LSA secret dumping.
- Detection would key on: one-to-many auth attempts across internal hosts, and tools reading the `SECURITY` registry hive or accessing LSA storage.
- Fix: unique local and service passwords (LAPS for local admin), network segmentation to limit spray blast radius, and services that do not run under ordinary domain accounts, because those passwords are what LSA secrets give up. Group managed service accounts avoid a human-set password that gets reused elsewhere.

**KRBTGT Golden Ticket across the trust (Golden Ticket, T1558.001; Valid Accounts, T1078.002).**
- Telemetry: Kerberos logon events (4768/4769) with anomalies such as tickets with excessive lifetimes, missing preceding AS-REQ, or encryption-type mismatches, and TGS requests presenting tickets the DC did not issue.
- Detection would key on: tickets whose properties do not match normal issuance (lifetime, RID/group membership, account that no longer exists), and inter-domain authentications that do not fit normal trust use.
- Fix: protect domain controllers as Tier 0, rotate the KRBTGT password twice if DC compromise is suspected, and treat every domain controller in the forest as equally sensitive. A child domain is not a security boundary. If two environments must not be able to compromise each other, they belong in separate forests.

The steps in between leave traces too:

| Stage | ATT&CK technique | What a defender would look for |
|---|---|---|
| Nmap recon | Active Scanning (T1595), Network Service Discovery (T1046) | A single external source touching many ports or hosts in a short window, in web server and firewall connection logs. |
| SSH with recovered creds | Valid Accounts (T1078), Remote Services: SSH (T1021.004) | A successful SSH login for an account that normally does not log in that way, or from the web host itself. |
| Lateral movement to the parent DC | Remote Services: SMB/Windows Admin Shares (T1021.002), Lateral Tool Transfer (T1570) | Remote service creation and admin-share writes between domain controllers (Event IDs 7045 and 5145). |
| Domain credential dump on the DC | OS Credential Dumping: DCSync (T1003.006) or NTDS (T1003.003) | Replication requests from a host that is not a domain controller, which is the classic DCSync tell. |

Each step is quiet on its own and loud in sequence. Password spraying, an LSA dump, and replication traffic from a host that is not a domain controller, all close together, is the story.

## Key takeaways

- One application-layer flaw on the perimeter was enough to start the chain. Everything after it was credential recovery and movement, which is how real intrusions usually unfold.
- Browser artifacts and on-host files were a reliable credential source. Perimeter hosts should not hold reusable secrets.
- The pivot only worked because the internal network was reachable once the perimeter host fell. Proper east-west segmentation would have contained the foothold.
- The forest fell to a KRBTGT Golden Ticket, which is a domain-controller-compromise problem, not a password problem. Protecting Tier 0 and the trust boundary is the control that matters most here.

## What I would do next

Rebuild the same chain with logging turned on (Sysmon on the Windows hosts, a SIEM collecting it), write the detections above, and see which of my own steps I can catch.

## References

- MITRE ATT&CK, Steal or Forge Kerberos Tickets: Golden Ticket (T1558.001): https://attack.mitre.org/techniques/T1558/001/
- MITRE ATT&CK, OS Credential Dumping: LSA Secrets (T1003.004): https://attack.mitre.org/techniques/T1003/004/
- MITRE ATT&CK, Protocol Tunneling (T1572): https://attack.mitre.org/techniques/T1572/
- Microsoft, KRBTGT account maintenance and Golden Ticket guidance: https://learn.microsoft.com/en-us/defender-for-identity/
- Repository: https://github.com/aashraymt/Red-Teaming-Simulation
