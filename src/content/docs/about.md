---
title: "About"
description: "Cybersecurity student at the University of Cincinnati, looking for a full-time security role starting Summer 2027."
kind: page
tags: [experience, certifications, skills, contact]
status: published
source: repo
---

I like breaking something and then writing the rule that catches it. My three internships were each in a different part of security, on purpose: I wanted to see the attacker's side, the identity layer, and the detection side before choosing where to go deeper.

I am looking for a full-time role starting Summer 2027: detection and SecOps engineering, red team and offensive security, application security, or AI security. I am based in Cincinnati, OH and open to relocation.

## Experience

The dates fall in the middle of the school year because my degree is a five-year co-op program. About one of those years is spent working full time, in blocks between semesters.

### Vertiv

IT Security Intern, Global Security Operations. Westerville, OH. May 2026 to Aug 2026.

Most of my summer was detection engineering in Google SecOps, writing and tuning YARA-L 2.0 rules on Microsoft Defender for Endpoint telemetry. This section stays at technique level. Internal systems, people, and rule text are left out on purpose.

* Tuned an encoded-PowerShell rule (T1059.001) from about 3,794 alerts in 3 days, roughly 1,265 a day, to about 7 a day. Most of the noise was legitimate IT automation, which I traced and isolated.
* Wrote a named pipe impersonation detection (T1134.001). I reproduced the technique on an isolated Windows host, worked out the logic from what Defender for Endpoint recorded, and baselined it against production so it would not fire on admin tooling.
* Threat-modeled IP-KVM hardware (PiKVM v4, NanoKVM). USB vendor and product IDs can be changed by whoever controls the device, so I validated 3 signals in Google SecOps and shipped behavioral detections on USB-gadget enumeration bursts and removable-media activity.
* Built a log-source health dashboard over a 4 TB/day ingestion pipeline. It exposed silent collection failures in 6 log sources.
* Integrated the 7AI agentic triage platform into Tier 1 triage by writing skill files on hostname conventions, log-source quirks, and escalation paths.
* Pentested a web application and its REST API with a senior engineer. We reported 15+ findings (3 Critical, including RCE and IDOR), and I co-authored the report that went to leadership.
* Triaged identity, malicious PowerShell, and endpoint alerts alongside SOC analysts.

Writing a rule is the quick part. Most of the work is finding out what normal looks like in a real environment, and checking that the logs you are counting on are arriving at all.

### IDamta

Cybersecurity Intern, identity and access management. Remote. Jan 2026 to Apr 2026.

* Configured and tested Okta SSO with OAuth 2.0 and SAML federation across enterprise applications.
* Tested each sign-in workflow for access-control and credential-compromise weaknesses under Zero Trust requirements.
* Diagnosed authentication, provisioning, and role-based access defects during integration testing.

### Eminence Ways

Application Security Intern. Kathmandu, Nepal. Jan 2025 to Apr 2025.

* Found 20+ vulnerabilities (3 Critical, 7 High) in web and Android applications, including IDOR, Stored XSS, and Broken Access Control. Each one went into the report with a CVSS score, a proof of concept, and remediation guidance.
* Built a Python and Bash recon pipeline around subfinder, ffuf, Nmap, and Masscan that ran across 500+ hosts.
* Worked with developers to integrate SAST and DAST tooling into a DevSecOps validation workflow.

The findings that mattered most were access-control bugs that no scanner flagged, which is why I automated recon and spent the saved time testing by hand. Client names and finding details stay with the client.

### Earlier

IT Risk Analyst apprenticeship with iQ4 Corporation, remote, Aug 2022 to Jan 2023: NIST CSF risk analysis, a simulated incident response exercise that I led, and executive risk reports.

## Education

University of Cincinnati, B.S. Cybersecurity. GPA 3.78/4.00. Dean's List four times. Expected May 2027.

Coursework: Intrusion Detection & Prevention, Network Security, Computer & Network Forensics, Data Structures & Algorithms.

## Skills

| Area | Tools and techniques I have used |
| --- | --- |
| Detection | Google SecOps (YARA-L 2.0), Microsoft Defender for Endpoint, Microsoft Sentinel (KQL), Elastic Stack, TheHive, MITRE ATT&CK |
| Offensive | Burp Suite, Nmap, ffuf, Impacket, CrackMapExec, Ligolo-ng, BloodHound |
| AppSec and API | OWASP Top 10, OWASP API Security Top 10, source code review, SAST/DAST, Okta SSO, OAuth 2.0, SAML |
| Binary and fuzzing | AFL++, libFuzzer, GDB, C |
| Cloud | AWS, Azure, GCP (log collection and monitoring labs) |
| AI security | Prompt injection, improper output handling, function-calling abuse (HTB Academy and PortSwigger labs) |
| Languages | Python, Bash, PowerShell, C/C++, SQL |

## Certifications

Where the issuer gives a public link, you can check the credential yourself.

| Certification | Issuer | Issued | Verify |
| --- | --- | --- | --- |
| CompTIA Security+ (SY0-701) | CompTIA | Sep 29, 2026 (expires Sep 29, 2029) | [Credly badge](https://www.credly.com/badges/e0b70c1f-1f37-4728-9ab9-ce1a90356f8f/public_url) |
| Certified API Red Team Analyst | CyberWarFare Labs | Feb 2026 | [Credential](https://labs.cyberwarfare.live/credential/achievement/69821b9c6d896ee83475a058) |
| Oracle Cloud Infrastructure 2025 Certified Generative AI Professional | Oracle | Oct 31, 2025 | [Oracle badge](https://catalog-education.oracle.com/ords/certview/sharebadge?id=AD9A450F79042C274CA81564BD378D411182B205B97DCD242AE2CFFC1C04A8FA) |
| Certified Multi-Cloud Blue Team Analyst | CyberWarFare Labs | Oct 2025 | [Credential](https://labs.cyberwarfare.live/credential/achievement/690384122e1ff651b77f860a) |
| APIsec Certified Practitioner (ACP) | APIsec University | Apr 8, 2025 | [Credly badge](https://www.credly.com/badges/ddf75623-fb3d-4b3c-b95f-92f3ecd56ce5) |
| Certified AppSec Practitioner (CAP), passed with merit | The SecOps Group | Mar 6, 2025 | [Certificate](https://candidate.speedexam.net/certificate.aspx?SSTATE=am4131EniU8ntjp4bO5mXa4HXsvSc1vH0s1SEM485D5vj26pLyWqo4gK0MGpA9TIkaawUO9R36sSi0p+k/7uQKBepFskYRNyPhwiBGpbqZw=) (ID 9734040) |
| Certified Blockchain Practitioner | The SecOps Group | Mar 2025 | Certificate ID 9750125 |
| Google Cybersecurity Specialization | Google (Coursera) | Aug 2024 | Credential ID P08R598TNP3C |

LinkedIn Learning courses: Burp Suite Essential Training; Learning the OWASP Top 10; Cybersecurity Foundations: Computer Forensics; Cybersecurity Foundations: GRC; AWS Administration: Security Fundamentals; IT and Cybersecurity Risk Management Essential Training.

## Hack The Box and CTFs

* Hack The Box: Hacker rank, 14 machines rooted, Season 9 Bronze and Silver badges ([profile](https://app.hackthebox.com/profile/1772828)). I only publish writeups for retired machines, and they are all in [Writing](/writing/).
* HTB Academy: [Prompt Phantom badge](https://academy.hackthebox.com/achievement/badge/0f4f8247-f177-11f0-9254-bea50ffe6cb4) for the Prompt Injection Attacks module, Jan 2026.
* Cyber@UC CTF team since August 2024. I mostly take cryptography and web exploitation challenges. Events so far include MetaCTF and CyberBay CTF.
* National Cyber League, Fall 2025 team game: top 7% ([scouting report](https://cyberskyline.com/report/C372CP3E068N)).
* Co-delivered a Burp Suite workshop for 40 Cyber@UC members, covering HTTP request smuggling, web cache poisoning, and OWASP Top 10 vulnerabilities.
* My first public writeups were three beginner picoCTF walkthroughs on [Medium](https://aashraymt.medium.com/) in 2025.

## Disclosure

Coordinated vulnerability disclosure: responsibly reported authentication and application-layer issues to organizations; details withheld under disclosure agreements.

## Contact

[LinkedIn](https://www.linkedin.com/in/aashray-tuladhar/) is the fastest way to reach me. Project code is on [GitHub](https://github.com/aashraymt). If you are an engineer and something in a writeup looks wrong, I would like to hear about it.
